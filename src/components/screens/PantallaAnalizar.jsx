// ═══════════════════════════════════════════════════════
// ANALIZAR — foto (protagonista) o texto
// ═══════════════════════════════════════════════════════
// Misma lógica que antes (análisis, borrador, macros conocidos, aclaración);
// cambia la presentación: "Hacer foto" es la acción principal, los detalles van
// plegados y el botón Analizar queda fijo abajo.
import { useState, useRef, useEffect } from "react";
import { Camera, Image as ImageIcon, PenLine, X, Sparkles, SlidersHorizontal } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import { analizarIA } from "../../lib/ai.js";
import { esCancelacion } from "../../lib/gemini-client.js";
import { comprimirImagen } from "../../lib/image.js";
import { TIPOS_COMIDA } from "../../lib/comidasFijas.js";
import { describirError } from "../../lib/errores.js";
import TopBar from "../ui/TopBar.jsx";
import Card from "../ui/Card.jsx";
import Button from "../ui/Button.jsx";
import IconButton from "../ui/IconButton.jsx";
import Chip from "../ui/Chip.jsx";
import TextArea from "../ui/TextArea.jsx";
import NumberField from "../ui/NumberField.jsx";
import Banner from "../ui/Banner.jsx";
import Disclosure from "../ui/Disclosure.jsx";
import MealTypeIcon from "../ui/MealTypeIcon.jsx";
import ActionBar, { espacioActionBar } from "../ui/ActionBar.jsx";
import AnalizandoOverlay from "../ui/AnalizandoOverlay.jsx";
import styles from "./PantallaAnalizar.module.css";

// `borrador` / `onBorrador`: el formulario se guarda en App para recuperarlo al
// volver desde Resultado o Aclaración (foto, nota, tipo de comida y macros).
export default function PantallaAnalizar({ borrador, onBorrador, onResultado, onClarificacion }) {
  const t = useT();
  const b = borrador ?? {};
  const [modo, setModo] = useState(b.modo ?? "foto");          // "foto" | "texto"
  const [tipo, setTipo] = useState(b.tipo ?? null);            // desayuno/comida/merienda/cena/postre
  const [prevista, setPrevista] = useState(b.prevista ?? null);
  const [b64, setB64] = useState(b.b64 ?? null);
  const [mime, setMime] = useState(b.mime ?? null);
  const [nota, setNota] = useState(b.nota ?? "");
  const [descripcion, setDescripcion] = useState(b.descripcion ?? "");   // modo texto
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [relevo, setRelevo] = useState(false);
  // Cancelar el análisis en curso: se corta la petición (o se descarta la
  // respuesta en Electron) y se vuelve al formulario con todo como estaba.
  const cancelarRef = useRef(null);
  useEffect(() => () => cancelarRef.current?.abort(), []);
  const [caloriasInput, setCaloriasInput] = useState(b.caloriasInput ?? "");
  const [proteinasInput, setProteinasInput] = useState(b.proteinasInput ?? "");
  const [carbosInput, setCarbosInput] = useState(b.carbosInput ?? "");
  const [grasasInput, setGrasasInput] = useState(b.grasasInput ?? "");
  // Antes había que pulsar "Sí, los conozco" para escribir valores; ahora los
  // campos están a la vista y cuentan en cuanto tienen algo.
  const sabeCalorias = [caloriasInput, proteinasInput, carbosInput, grasasInput].some((v) => v !== "") ? true : null;

  useEffect(() => {
    onBorrador?.({ modo, tipo, prevista, b64, mime, nota, descripcion, sabeCalorias,
      caloriasInput, proteinasInput, carbosInput, grasasInput });
  }, [onBorrador, modo, tipo, prevista, b64, mime, nota, descripcion, sabeCalorias,
      caloriasInput, proteinasInput, carbosInput, grasasInput]);
  const galeriaRef = useRef(null);
  const camaraRef = useRef(null);
  const errorRef = useRef(null);
  // Si hay un error, se lleva a la vista (puede quedar debajo del pliegue).
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [error]);

  const cambiarModo = (m) => {
    setModo(m);
    setError(null);
    if (m !== "foto")  { setPrevista(null); setB64(null); setMime(null); }
    if (m !== "texto") { setDescripcion(""); }
  };

  const manejarArchivo = async f => {
    if (!f) return;
    setError(null);
    try {
      const { dataUrl, base64, mime: m } = await comprimirImagen(f);
      setPrevista(dataUrl); setB64(base64); setMime(m);
    } catch (e) {
      setError({ titulo: null, mensaje: e?.message || t("analizar.err_imagen"), reintentar: false });
    }
  };

  const analizar = async () => {
    if (modo === "foto" && !b64) return;
    if (modo === "texto" && !descripcion.trim()) return;

    setCargando(true); setError(null); setRelevo(false);
    const ctl = new AbortController();
    cancelarRef.current = ctl;
    try {
      // Construir objeto macros con los campos que el usuario rellenó
      const macrosUsuario = sabeCalorias === true ? {
        ...(caloriasInput  !== "" ? { calorias:  Number(caloriasInput)  } : {}),
        ...(proteinasInput !== "" ? { proteinas: Number(proteinasInput) } : {}),
        ...(carbosInput    !== "" ? { carbos:    Number(carbosInput)    } : {}),
        ...(grasasInput    !== "" ? { grasas:    Number(grasasInput)    } : {}),
      } : null;
      const macrosFinal = (macrosUsuario && Object.keys(macrosUsuario).length > 0)
        ? macrosUsuario : null;

      // MODO TEXTO con los 4 macros completos → sin llamada a la IA
      if (modo === "texto") {
        const todosCubiertos =
          macrosFinal?.calorias  != null && macrosFinal?.proteinas != null &&
          macrosFinal?.carbos    != null && macrosFinal?.grasas    != null;

        if (todosCubiertos) {
          const res = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            createdAt: new Date().toISOString(),
            userNote: descripcion,
            mealName: descripcion.trim().slice(0, 80) || t("data.comida_manual"),
            summary: t("data.manual_summary"),
            caloriesKcal:   macrosFinal.calorias,
            proteinG:       macrosFinal.proteinas,
            carbohydratesG: macrosFinal.carbos,
            fatG:           macrosFinal.grasas,
            fiberG: null, sugarG: null, sodiumMg: null,
            confidence: "high",
            detectedFoods: [{ name: descripcion.trim().slice(0, 80), estimated_amount: "manual", confidence: "high" }],
            uncertaintyNotes: [],
            accuracyTips: [],
            healthNotes: [t("data.manual_health")],
          };
          res.mealType = tipo;
          onResultado(res, null, null, descripcion, macrosFinal, tipo);
          return;
        }
      }

      // MODO FOTO o MODO TEXTO con macros incompletos → llamar a la IA
      const b64Final   = modo === "foto" ? b64 : null;
      const mimeActual = modo === "foto" ? mime : null;
      const notaFinal  = modo === "foto" ? nota : descripcion;

      const res = await analizarIA(b64Final, mimeActual, notaFinal, macrosFinal, { signal: ctl.signal, alRelevo: () => setRelevo(true) });
      if (ctl.signal.aborted) return;
      res.mealType = tipo;
      if (res.confidence === "low") {
        onClarificacion(res, b64Final, mimeActual, notaFinal, macrosFinal, tipo);
      } else {
        onResultado(res, b64Final, mimeActual, notaFinal, macrosFinal, tipo);
      }
    } catch (e) {
      if (ctl.signal.aborted || esCancelacion(e)) return;   // cancelado por el usuario: sin error
      console.error("[NutriAI] Error en analizar:", e?.message || String(e), e);
      const d = describirError(e);
      setError({ titulo: d.titulo || t("analizar.err_titulo"), mensaje: d.mensaje || t("analizar.err_generico"), reintentar: true });
    } finally {
      if (cancelarRef.current === ctl) cancelarRef.current = null;
      setCargando(false);
    }
  };

  const puedeAnalizar = modo === "foto" ? !!b64 : descripcion.trim().length > 0;
  const hayDetalles = !!nota.trim() || sabeCalorias === true;

  return (
    <div className={styles.pagina}>
      <TopBar title={t("nav.analizar")} subtitle={modo === "foto" ? t("analizar.sub_foto") : t("analizar.sub_texto")} />

      <div className={`${styles.contenido} nai-entra`}>
        {modo === "foto" ? (
          prevista ? (
            <div className={styles.previa}>
              <div className={styles.fotoMarco}>
                <img src={prevista} alt={t("analizar.alt_comida")} className={styles.foto} />
                <IconButton variant="filled" icon={<X />} label={t("analizar.quitar_foto")} className={styles.quitar}
                  onClick={() => { setPrevista(null); setB64(null); setMime(null); }} />
              </div>
              <div className={styles.fotoAcciones}>
                <Button variant="secondary" icon={<Camera />} onClick={() => camaraRef.current?.click()}>{t("analizar.cambiar_foto")}</Button>
                <Button variant="secondary" icon={<ImageIcon />} onClick={() => galeriaRef.current?.click()}>{t("analizar.galeria")}</Button>
              </div>
            </div>
          ) : (
            <Card padding="lg" className={styles.hero}>
              <span className={styles.heroIcono} aria-hidden="true"><Camera /></span>
              <h2 className={styles.heroTitulo}>{t("analizar.hero")}</h2>
              <p className={styles.heroSub}>{t("analizar.hero_sub")}</p>
              <Button size="lg" fullWidth icon={<Camera />} onClick={() => camaraRef.current?.click()}>{t("analizar.hacer_foto")}</Button>
              <div className={styles.heroSecundarias}>
                <Button variant="secondary" icon={<ImageIcon />} onClick={() => galeriaRef.current?.click()}>{t("analizar.galeria")}</Button>
                <Button variant="secondary" icon={<PenLine />} onClick={() => cambiarModo("texto")}>{t("analizar.escribir")}</Button>
              </div>
            </Card>
          )
        ) : (
          <div className={styles.texto}>
            <TextArea label={t("analizar.desc_label")} value={descripcion} onChange={(e) => setDescripcion(e.target.value)}
              placeholder={t("analizar.desc_ph")} rows={5} hint={t("analizar.desc_ej")} />
            <Button variant="ghost" icon={<Camera />} onClick={() => cambiarModo("foto")} className={styles.usarFoto}>{t("analizar.usar_foto")}</Button>
          </div>
        )}
        <input ref={galeriaRef} type="file" accept="image/*" hidden onChange={e => { manejarArchivo(e.target.files[0]); e.target.value = ""; }} />
        <input ref={camaraRef} type="file" accept="image/*" capture="environment" hidden onChange={e => { manejarArchivo(e.target.files[0]); e.target.value = ""; }} />

        <fieldset className={styles.tipos}>
          <legend className={styles.legend}>{t("comida.tipo_label")}</legend>
          <div className={styles.chips}>
            {TIPOS_COMIDA.map(({ id }) => (
              <Chip key={id} icon={<MealTypeIcon type={id} />} selected={tipo === id} onClick={() => setTipo(tipo === id ? null : id)}>
                {t(`comida.tipo.${id}`)}
              </Chip>
            ))}
          </div>
        </fieldset>

        <Disclosure icon={<SlidersHorizontal />} title={t("analizar.anadir_detalles")} subtitle={t("analizar.detalles_sub")} defaultOpen={hayDetalles}>
          {modo === "foto" && (
            <TextArea label={t("analizar.detalles")} value={nota} onChange={(e) => setNota(e.target.value)}
              placeholder={t("analizar.detalles_ph")} rows={3} hint={t("analizar.detalles_ej")} />
          )}
          <fieldset className={styles.valores}>
            <legend className={styles.legend}>{t("analizar.valores")}</legend>
            <p className={styles.nota}>{t("pcal.opcionales")}</p>
            <NumberField label={t("pcal.calorias")} unit="kcal" value={caloriasInput} onChange={setCaloriasInput} placeholder={t("pcal.cal_ph")} decimal inputMode="decimal" />
            <div className={styles.macros}>
              <NumberField label={t("macro.proteina")} unit="g" value={proteinasInput} onChange={setProteinasInput} placeholder={t("pcal.prot_ph")} decimal inputMode="decimal" />
              <NumberField label={t("macro.carbos")} unit="g" value={carbosInput} onChange={setCarbosInput} placeholder={t("pcal.carb_ph")} decimal inputMode="decimal" />
              <NumberField label={t("macro.grasa")} unit="g" value={grasasInput} onChange={setGrasasInput} placeholder={t("pcal.fat_ph")} decimal inputMode="decimal" />
            </div>
            <p className={styles.nota}>{t("pcal.definitivos")}</p>
          </fieldset>
        </Disclosure>

        <div aria-live="polite" ref={errorRef}>
          {error && (
            <Banner tone="danger" title={error.titulo}
              action={error.reintentar && <Button variant="secondary" onClick={analizar}>{t("comun.reintentar")}</Button>}>
              {error.mensaje}{error.reintentar && <> {t("error.nada_perdido")}</>}
            </Banner>
          )}
        </div>

        <p className={styles.pie}>{t("analizar.footer")}</p>
        <div className={espacioActionBar} />
      </div>

      {/* Sin foto, la acción principal es "Hacer foto": la barra aparece al haber algo que analizar. */}
      {(puedeAnalizar || modo === "texto") && (
        <ActionBar withNav>
          <Button size="lg" icon={<Sparkles />} disabled={!puedeAnalizar || cargando} loading={cargando} onClick={analizar}>
            {t("analizar.analizar")}
          </Button>
        </ActionBar>
      )}

      {cargando && <AnalizandoOverlay imagen={modo === "foto" ? prevista : null} modo={modo} relevo={relevo}
        onCancelar={() => cancelarRef.current?.abort()} />}
    </div>
  );
}
