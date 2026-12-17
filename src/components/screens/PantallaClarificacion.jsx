// ═══════════════════════════════════════════════════════
// ACLARACIÓN — hoja sobre Analizar cuando la confianza es baja
// ═══════════════════════════════════════════════════════
// Misma lógica que antes: reanaliza con la aclaración y/o valores conocidos,
// o usa la estimación actual (siempre visible en el pie de la hoja).
import { useState } from "react";
import { Sparkles, SlidersHorizontal } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import { analizarIA } from "../../lib/ai.js";
import { describirError } from "../../lib/errores.js";
import BottomSheet from "../ui/BottomSheet.jsx";
import Button from "../ui/Button.jsx";
import Banner from "../ui/Banner.jsx";
import TextArea from "../ui/TextArea.jsx";
import NumberField from "../ui/NumberField.jsx";
import Disclosure from "../ui/Disclosure.jsx";
import ConfidenceBadge from "../ui/ConfidenceBadge.jsx";
import styles from "./PantallaClarificacion.module.css";

export default function PantallaClarificacion({ analisisInicial, datosImagen, onResultado, onVolver }) {
  const t = useT();
  const [clarificacion, setClarificacion] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const { b64, mime, notaOriginal, macrosUsuario: macrosPrevios } = datosImagen;
  // Pre-rellenar si el usuario ya introdujo valores en la pantalla anterior
  const [caloriasInput,  setCaloriasInput]  = useState(macrosPrevios?.calorias  != null ? String(macrosPrevios.calorias)  : "");
  const [proteinasInput, setProteinasInput] = useState(macrosPrevios?.proteinas != null ? String(macrosPrevios.proteinas) : "");
  const [carbosInput,    setCarbosInput]    = useState(macrosPrevios?.carbos    != null ? String(macrosPrevios.carbos)    : "");
  const [grasasInput,    setGrasasInput]    = useState(macrosPrevios?.grasas    != null ? String(macrosPrevios.grasas)    : "");
  const hayMacros = [caloriasInput, proteinasInput, carbosInput, grasasInput].some(v => v !== "");

  const reanalizar = async () => {
    setCargando(true); setError(null);
    const macrosUsuario = hayMacros ? {
      ...(caloriasInput  !== "" ? { calorias:  Number(caloriasInput)  } : {}),
      ...(proteinasInput !== "" ? { proteinas: Number(proteinasInput) } : {}),
      ...(carbosInput    !== "" ? { carbos:    Number(carbosInput)    } : {}),
      ...(grasasInput    !== "" ? { grasas:    Number(grasasInput)    } : {}),
    } : null;
    const macrosFinal = (macrosUsuario && Object.keys(macrosUsuario).length > 0) ? macrosUsuario : null;
    try {
      const alimentosInciertos = analisisInicial.detectedFoods
        .filter(f => f.confidence === "low")
        .map(f => f.name)
        .join(", ");

      const notaCombinada = [
        notaOriginal,
        clarificacion,
        alimentosInciertos ? `La IA no estaba segura sobre: ${alimentosInciertos}` : "",
      ].filter(Boolean).join(". ");

      const res = await analizarIA(b64, mime, notaCombinada, macrosFinal);
      // Se pasan los datos del análisis (con la aclaración) para que Resultado
      // pueda volver a reanalizar con correcciones.
      onResultado(res, {
        b64, mime,
        notaOriginal: [notaOriginal, clarificacion.trim()].filter(Boolean).join(". "),
        macrosUsuario: macrosFinal,
      });
    } catch (e) {
      const d = describirError(e);
      setError({ titulo: d.titulo || t("clarif.err"), mensaje: d.mensaje });
    } finally {
      setCargando(false);
    }
  };

  // Se puede reanalizar con una aclaración escrita o con algún macro indicado.
  const puedeReanalizar = (clarificacion.trim() !== "" || hayMacros) && !cargando;
  const usarEstimacionActual = () => onResultado(analisisInicial);

  const inciertos = analisisInicial.detectedFoods.filter(f => f.confidence === "low");
  const notas = analisisInicial.uncertaintyNotes ?? [];

  return (
    <BottomSheet open onClose={cargando ? () => {} : onVolver} title={t("clarif.titulo")}
      footer={<>
        <Button size="lg" fullWidth icon={<Sparkles />} onClick={reanalizar} disabled={!puedeReanalizar} loading={cargando}>
          {cargando ? t("clarif.reanalizando") : t("clarif.reanalizar")}
        </Button>
        <Button variant="secondary" fullWidth onClick={usarEstimacionActual} disabled={cargando}>{t("clarif.usar_actual")}</Button>
      </>}>
      <div className={styles.cuerpo}>
        <div className={styles.cabecera}>
          <ConfidenceBadge level="low" />
          <p className={styles.sub}>{t("clarif.mejora")}</p>
        </div>

        {(inciertos.length > 0 || notas.length > 0) && (
          <section className={styles.dudas} aria-labelledby="clarif-dudas">
            <h3 id="clarif-dudas" className={styles.h3}>{t("clarif.dudas")}</h3>
            {inciertos.length > 0 && (
              <ul className={`${styles.lista} nai-escalonada`}>
                {inciertos.map((f, i) => (
                  <li key={i} className={styles.item}>
                    <span className={styles.nombre}>{f.name}</span>
                    {f.estimated_amount && <span className={styles.cant}>{f.estimated_amount}</span>}
                  </li>
                ))}
              </ul>
            )}
            {notas.length > 0 && (
              <ul className={styles.notas}>
                {notas.map((n, i) => <li key={i}>{n}</li>)}
              </ul>
            )}
          </section>
        )}

        <TextArea label={t("clarif.aclaracion")} value={clarificacion} onChange={e => setClarificacion(e.target.value)}
          placeholder={t("clarif.aclaracion_ph")} rows={4} hint={t("clarif.aclaracion_ej")} />

        <Disclosure icon={<SlidersHorizontal />} title={t("analizar.valores")} subtitle={t("pcal.opcionales")} defaultOpen={hayMacros}>
          <NumberField label={t("pcal.calorias")} unit="kcal" value={caloriasInput} onChange={setCaloriasInput} placeholder={t("pcal.cal_ph")} decimal />
          <div className={styles.macros}>
            <NumberField label={t("macro.proteina")} unit="g" value={proteinasInput} onChange={setProteinasInput} placeholder={t("pcal.prot_ph")} decimal />
            <NumberField label={t("macro.carbos")} unit="g" value={carbosInput} onChange={setCarbosInput} placeholder={t("pcal.carb_ph")} decimal />
            <NumberField label={t("macro.grasa")} unit="g" value={grasasInput} onChange={setGrasasInput} placeholder={t("pcal.fat_ph")} decimal />
          </div>
          <p className={styles.nota}>{t("pcal.definitivos")}</p>
        </Disclosure>

        <div aria-live="polite">
          {error && <Banner tone="danger" title={error.titulo}>{error.mensaje} {t("error.nada_perdido")}</Banner>}
        </div>
      </div>
    </BottomSheet>
  );
}
