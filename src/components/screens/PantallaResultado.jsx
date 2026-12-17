// ═══════════════════════════════════════════════════════
// RESULTADO del análisis
// ═══════════════════════════════════════════════════════
// Misma lógica que antes (editar alimentos, recalcular con correcciones,
// guardar sin perder lo editado). Cambia la jerarquía: foto, nombre y
// confianza; calorías grandes y reparto de macros; alimentos como filas que se
// editan en una hoja; notas plegadas; Guardar fijo abajo.
import { useEffect, useRef, useState } from "react";
import { Plus, Pencil, Trash2, Sparkles, AlertCircle, Target, HeartPulse } from "lucide-react";
import { useT, useIdioma } from "../../lib/i18n.jsx";
import { analizarIA } from "../../lib/ai.js";
import { describirError } from "../../lib/errores.js";
import { crearMiniatura } from "../../lib/image.js";
import TopBar from "../ui/TopBar.jsx";
import Contador from "../ui/Contador.jsx";
import Card from "../ui/Card.jsx";
import Button from "../ui/Button.jsx";
import Banner from "../ui/Banner.jsx";
import TextField from "../ui/TextField.jsx";
import BottomSheet from "../ui/BottomSheet.jsx";
import Disclosure from "../ui/Disclosure.jsx";
import ConfidenceBadge from "../ui/ConfidenceBadge.jsx";
import FoodImage from "../ui/FoodImage.jsx";
import MacroSplitBar from "../ui/MacroSplitBar.jsx";
import ActionBar, { espacioActionBar } from "../ui/ActionBar.jsx";
import styles from "./PantallaResultado.module.css";

export default function PantallaResultado({ analisis: a, datosImagen, onReanalizar, onGuardar, onNuevaComida, onVolver }) {
  const t = useT();
  const { locale } = useIdioma();
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const [alimentos, setAlimentos] = useState(a?.detectedFoods ?? []);
  const [editandoIdx, setEditandoIdx] = useState(null);
  const [editNombre, setEditNombre] = useState("");
  const [editCantidad, setEditCantidad] = useState("");
  const [reanalizando, setReanalizando] = useState(false);
  const [errorRe, setErrorRe] = useState(null);
  const [snapshot] = useState(() => JSON.stringify(a?.detectedFoods ?? []));

  const modificado = JSON.stringify(alimentos) !== snapshot;

  const abrirEditor = (i) => {
    setEditandoIdx(i);
    setEditNombre(alimentos[i]?.name ?? "");
    setEditCantidad(alimentos[i]?.estimated_amount ?? "");
    setErrorRe(null);
  };

  // Aplica la edición en curso (nombre/cantidad) sobre una lista de alimentos.
  const conEdicion = (lista) => lista.map((f, i) => i === editandoIdx ? {
    ...f,
    name: editNombre.trim() || f.name,
    estimated_amount: editCantidad.trim() || f.estimated_amount,
  } : f);

  const confirmarEdicion = () => {
    if (editandoIdx === null) return;
    setAlimentos(prev => conEdicion(prev));
    setEditandoIdx(null);
  };

  // Miniatura de la foto para guardarla con la comida: se prepara en cuanto se
  // abre el Resultado, para que Guardar no tenga que esperar.
  const fotoRef = useRef(null);
  const miniatura = useRef(null);
  useEffect(() => {
    miniatura.current = datosImagen?.b64
      ? crearMiniatura(`data:${datosImagen.mime || "image/jpeg"};base64,${datosImagen.b64}`)
      : null;
  }, [datosImagen?.b64, datosImagen?.mime]);

  // Guardar nunca descarta lo corregido: se guarda la lista de alimentos tal
  // como está en pantalla (incluida una edición abierta sin confirmar).
  const guardar = async () => {
    const lista = editandoIdx === null ? alimentos : conEdicion(alimentos);
    const foto = miniatura.current ? await miniatura.current : null;
    const vuelo = fotoRef.current?.getBoundingClientRect() ?? null;
    onGuardar(lista, { foto, vuelo });
  };

  const eliminarAlimento = (i) => {
    setAlimentos(prev => prev.filter((_, idx) => idx !== i));
    setEditandoIdx(null);
  };

  const puedeReanalizar = !!(datosImagen?.b64 || datosImagen?.notaOriginal);
  const reanalizar = async () => {
    // Con foto se reanaliza la imagen; en el análisis por texto, la descripción.
    if (!datosImagen?.b64 && !datosImagen?.notaOriginal) return;
    setReanalizando(true); setErrorRe(null);
    try {
      const listaCorregida = alimentos
        .map(f => `${f.name}${f.estimated_amount ? ` (${f.estimated_amount})` : ""}`)
        .join(", ");
      const notaCombinada = [
        datosImagen.notaOriginal,
        `Corrección del usuario sobre los alimentos: ${listaCorregida}`,
      ].filter(Boolean).join(". ");

      const res = await analizarIA(
        datosImagen.b64 ?? null, datosImagen.mime ?? null,
        notaCombinada,
        datosImagen.macrosUsuario ?? null
      );
      // Mantener la lista corregida por el usuario
      res.detectedFoods = alimentos;
      onReanalizar(res);
    } catch (e) {
      const d = describirError(e);
      setErrorRe({ titulo: d.titulo || t("resultado.err_re"), mensaje: d.titulo ? d.mensaje : (d.mensaje || null) });
    } finally {
      setReanalizando(false);
    }
  };

  if (!a) return null;

  const foto = datosImagen?.b64 ? `data:${datosImagen.mime || "image/jpeg"};base64,${datosImagen.b64}` : null;
  const extras = [
    a.fiberG != null && { l: t("resultado.fibra"), v: `${nf.format(a.fiberG)} g` },
    a.sugarG != null && { l: t("resultado.azucar"), v: `${nf.format(a.sugarG)} g` },
    a.sodiumMg != null && { l: t("resultado.sodio"), v: `${nf.format(a.sodiumMg)} mg` },
  ].filter(Boolean);
  const listaNotas = (arr) => <ul className={styles.notas}>{arr.map((n, i) => <li key={i}>{n}</li>)}</ul>;

  return (
    <div className={styles.pagina}>
      <TopBar title={t("resultado.titulo")} onBack={onVolver} />

      <div className={`${styles.contenido} nai-entra`}>
        <header className={styles.cabecera}>
          {foto && <FoodImage ref={fotoRef} src={foto} alt={a.mealName} ratio="4 / 3" rounded="xl" />}
          <div className={styles.nombreFila}>
            <h2 className={styles.nombre}>{a.mealName}</h2>
            <ConfidenceBadge level={a.confidence} />
          </div>
          {a.summary && <p className={styles.resumen}>{a.summary}</p>}
        </header>

        <Card padding="lg" className={styles.totales}>
          <p className={styles.kcal}><span className={styles.kcalNum}><Contador valor={a.caloriesKcal} formato={nf.format} /></span> <span className={styles.kcalUd}>kcal</span></p>
          <MacroSplitBar protein={a.proteinG} carbs={a.carbohydratesG} fat={a.fatG} />
          {Boolean(a.fiberG || a.sugarG || a.sodiumMg) && (
            <dl className={styles.extras} aria-label={t("resultado.info_extra")}>
              {extras.map((x) => <div key={x.l} className={styles.extra}><dt>{x.l}</dt><dd>{x.v}</dd></div>)}
            </dl>
          )}
        </Card>

        <section className={styles.seccion} aria-labelledby="res-alimentos">
          <h3 id="res-alimentos" className={styles.h3}>{t("resultado.detectados")}</h3>
          {alimentos.length > 0 ? (
            <ul className={`${styles.lista} nai-escalonada`}>
              {alimentos.map((f, i) => (
                <li key={i}>
                  <button type="button" className={styles.fila} onClick={() => abrirEditor(i)}
                    aria-label={`${t("resultado.edit_alim")}: ${f.name}${f.estimated_amount ? `, ${f.estimated_amount}` : ""}`}>
                    <span className={styles.filaTextos}>
                      <span className={styles.filaNombre}>{f.name}</span>
                      {f.estimated_amount && <span className={styles.filaCant}>{f.estimated_amount}</span>}
                    </span>
                    {f.confidence && f.confidence !== "high" && <ConfidenceBadge level={f.confidence} />}
                    <Pencil className={styles.lapiz} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className={styles.vacio}>{t("resultado.sin_alimentos")}</p>}

          <div aria-live="polite" className={styles.avisos}>
            {modificado && (
              <Banner tone="warning"
                action={<Button variant="secondary" icon={<Sparkles />} onClick={reanalizar} loading={reanalizando} disabled={reanalizando || !puedeReanalizar}>
                  {reanalizando ? t("resultado.reanalizando") : t("resultado.recalcular")}
                </Button>}>
                {t("resultado.cambios")}
              </Banner>
            )}
            {errorRe && <Banner tone="danger" title={errorRe.titulo}>{errorRe.mensaje} {t("error.nada_perdido")}</Banner>}
          </div>
        </section>

        {(a.uncertaintyNotes?.length > 0 || a.accuracyTips?.length > 0 || a.healthNotes?.length > 0) && (
          <div className={styles.plegables}>
            {a.uncertaintyNotes?.length > 0 && <Disclosure icon={<AlertCircle />} title={t("resultado.notas_inc")}>{listaNotas(a.uncertaintyNotes)}</Disclosure>}
            {a.accuracyTips?.length > 0 && <Disclosure icon={<Target />} title={t("resultado.consejos")}>{listaNotas(a.accuracyTips)}</Disclosure>}
            {a.healthNotes?.length > 0 && <Disclosure icon={<HeartPulse />} title={t("resultado.notas_salud")}>{listaNotas(a.healthNotes)}</Disclosure>}
          </div>
        )}
        <div className={espacioActionBar} />
      </div>

      <ActionBar>
        <Button size="lg" variant="secondary" onClick={onNuevaComida} className={styles.nueva}>{t("resultado.nueva")}</Button>
        <Button size="lg" icon={<Plus />} onClick={guardar} className={styles.guardar}>{t("resultado.guardar")}</Button>
      </ActionBar>

      <BottomSheet open={editandoIdx !== null} onClose={() => setEditandoIdx(null)} title={t("resultado.edit_alim")}
        footer={<>
          <Button fullWidth onClick={confirmarEdicion}>{t("resultado.confirmar")}</Button>
          <Button fullWidth variant="ghost" icon={<Trash2 />} className={styles.eliminar} onClick={() => eliminarAlimento(editandoIdx)}>{t("resultado.elim_alim")}</Button>
        </>}>
        <div className={styles.editor}>
          <TextField label={t("resultado.nombre")} value={editNombre} onChange={e => setEditNombre(e.target.value)} />
          <TextField label={t("resultado.cantidad")} value={editCantidad} onChange={e => setEditCantidad(e.target.value)} placeholder={t("resultado.cant_ph")} />
        </div>
      </BottomSheet>
    </div>
  );
}
