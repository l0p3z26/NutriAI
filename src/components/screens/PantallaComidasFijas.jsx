// ═══════════════════════════════════════════════════════
// COMIDAS FRECUENTES por franja
// ═══════════════════════════════════════════════════════
// El usuario define, p. ej., su desayuno habitual una vez (a mano o CON IA:
// foto/texto) y la app lo añade solo cada día dentro de su franja horaria (a la
// hora de inicio), sin volver a gastar IA. Misma lógica que antes; el editor
// ahora es una hoja inferior.
import { useState, useEffect, useRef } from "react";
import { Check, Trash2, Pencil, Plus, Camera, Image as ImageIcon, X, Sparkles } from "lucide-react";
import { useT, traducir } from "../../lib/i18n.jsx";
import { useAtras } from "../../lib/back.jsx";
import { analizarIA } from "../../lib/ai.js";
import { traducirError } from "../../lib/apiKey.js";
import { comprimirImagen } from "../../lib/image.js";
import { FRANJAS_FRECUENTES, fmtFranja, getComidasFijas, setComidaFija, borrarComidaFija } from "../../lib/comidasFijas.js";
import TopBar from "../ui/TopBar.jsx";
import Button from "../ui/Button.jsx";
import IconButton from "../ui/IconButton.jsx";
import Banner from "../ui/Banner.jsx";
import BottomSheet from "../ui/BottomSheet.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import TextField from "../ui/TextField.jsx";
import TextArea from "../ui/TextArea.jsx";
import NumberField from "../ui/NumberField.jsx";
import MealTypeIcon from "../ui/MealTypeIcon.jsx";
import styles from "./PantallaComidasFijas.module.css";

export default function PantallaComidasFijas({ onVolver }) {
  const t = useT();
  const [fijas, setFijas] = useState({});
  const [editando, setEditando] = useState(null);   // id de tipo en edición
  const [form, setForm] = useState({ mealName: "", caloriesKcal: "", proteinG: "", carbohydratesG: "", fatG: "" });

  // Análisis por IA (para rellenar el formulario a partir de foto/texto).
  const [aiDesc, setAiDesc] = useState("");
  const [aiPrev, setAiPrev] = useState(null);
  const [aiB64, setAiB64] = useState(null);
  const [aiMime, setAiMime] = useState(null);
  const [analizando, setAnalizando] = useState(false);
  const [errorIA, setErrorIA] = useState(null);
  const galeriaRef = useRef(null);
  const camaraRef = useRef(null);

  useAtras(() => { if (editando) { cerrarEditor(); return true; } onVolver(); return true; });

  useEffect(() => { getComidasFijas().then(setFijas); }, []);

  const resetAI = () => { setAiDesc(""); setAiPrev(null); setAiB64(null); setAiMime(null); setErrorIA(null); setAnalizando(false); };
  const cerrarEditor = () => { setEditando(null); resetAI(); };

  const abrirEditor = (tipo) => {
    resetAI();
    const f = fijas[tipo];
    setForm(f
      ? { mealName: f.mealName || "", caloriesKcal: String(f.caloriesKcal ?? ""), proteinG: String(f.proteinG ?? ""), carbohydratesG: String(f.carbohydratesG ?? ""), fatG: String(f.fatG ?? "") }
      : { mealName: "", caloriesKcal: "", proteinG: "", carbohydratesG: "", fatG: "" });
    setEditando(tipo);
  };

  const manejarFoto = async (file) => {
    if (!file) return;
    setErrorIA(null);
    try {
      const { dataUrl, base64, mime } = await comprimirImagen(file);
      setAiPrev(dataUrl); setAiB64(base64); setAiMime(mime);
    } catch (e) { setErrorIA(e?.message || traducir("fijas.ia_err")); }
  };

  const puedeAnalizar = !!aiB64 || aiDesc.trim().length > 0;
  const analizarConIA = async () => {
    if (!puedeAnalizar || analizando) return;
    setAnalizando(true); setErrorIA(null);
    try {
      const res = await analizarIA(aiB64, aiMime, aiDesc.trim(), null);
      setForm({
        mealName: res.mealName || aiDesc.trim().slice(0, 60),
        caloriesKcal: String(Math.round(res.caloriesKcal || 0)),
        proteinG: String(Math.round(res.proteinG || 0)),
        carbohydratesG: String(Math.round(res.carbohydratesG || 0)),
        fatG: String(Math.round(res.fatG || 0)),
      });
    } catch (e) { setErrorIA(traducirError(e)); }
    finally { setAnalizando(false); }
  };

  const num = (v) => v.replace(/[^\d]/g, "");
  const valido = form.mealName.trim() && form.caloriesKcal !== "";

  const guardar = async () => {
    if (!valido) return;
    const plantilla = {
      mealName: form.mealName.trim(),
      caloriesKcal: Number(form.caloriesKcal) || 0,
      proteinG: Number(form.proteinG) || 0,
      carbohydratesG: Number(form.carbohydratesG) || 0,
      fatG: Number(form.fatG) || 0,
    };
    await setComidaFija(editando, plantilla);
    setFijas(await getComidasFijas());
    cerrarEditor();
  };

  // Quitar pide confirmación con un diálogo propio (antes window.confirm).
  const [aQuitar, setAQuitar] = useState(null);
  const quitar = async (tipo) => {
    await borrarComidaFija(tipo);
    setFijas(await getComidasFijas());
  };

  const set = (clave) => (v) => setForm((f) => ({ ...f, [clave]: num(v) }));
  const slotEditando = FRANJAS_FRECUENTES.find((s) => s.id === editando);

  return (
    <div className={styles.pagina}>
      <TopBar title={t("fijas.titulo")} onBack={onVolver} />
      <div className={`${styles.contenido} nai-entra`}>
        <p className={styles.texto}>{t("fijas.sub")}</p>
        <ul className={`${styles.lista} nai-escalonada`}>
          {FRANJAS_FRECUENTES.map((slot) => {
            const { id } = slot;
            const f = fijas[id];
            return (
              <li key={id} className={styles.fila}>
                <span className={styles.icono} aria-hidden="true"><MealTypeIcon type={slot.tipo} /></span>
                <span className={styles.textos}>
                  <span className={styles.titulo}>{t(`frec.slot.${id}`)} <span className={styles.franja}>{fmtFranja(slot)}</span></span>
                  <span className={f ? styles.valor : styles.vacio}>{f ? `${f.mealName} · ${f.caloriesKcal} kcal` : t("fijas.sin_config")}</span>
                </span>
                {f && <IconButton icon={<Trash2 />} label={`${t("fijas.quitar")}: ${t(`frec.slot.${id}`)}`} onClick={() => setAQuitar(id)} className={styles.quitar} />}
                <Button variant="secondary" icon={f ? <Pencil /> : <Plus />} onClick={() => abrirEditor(id)} className={styles.accion}
                  aria-label={`${f ? t("fijas.editar") : t("fijas.configurar")}: ${t(`frec.slot.${id}`)}`}>
                  {f ? t("fijas.editar") : t("fijas.configurar")}
                </Button>
              </li>
            );
          })}
        </ul>
      </div>

      <BottomSheet open={!!editando} onClose={cerrarEditor} title={slotEditando ? `${t(`frec.slot.${slotEditando.id}`)} · ${fmtFranja(slotEditando)}` : ""}
        footer={
          <div className={styles.pie}>
            <Button variant="secondary" onClick={cerrarEditor}>{t("fijas.cancelar")}</Button>
            <Button icon={<Check />} onClick={guardar} disabled={!valido}>{t("fijas.guardar")}</Button>
          </div>
        }>
        <div className={styles.editor}>
          <section className={styles.ia} aria-labelledby="fijas-ia">
            <h3 id="fijas-ia" className={styles.iaTitulo}><Sparkles aria-hidden="true" />{t("fijas.ia_titulo")}</h3>
            {aiPrev && (
              <div className={styles.fotoMarco}>
                <img src={aiPrev} alt="" className={styles.foto} />
                <IconButton variant="filled" icon={<X />} label={t("analizar.quitar_foto")} className={styles.quitarFoto}
                  onClick={() => { setAiPrev(null); setAiB64(null); setAiMime(null); }} />
              </div>
            )}
            <TextArea label={t("fijas.ia_ph")} value={aiDesc} onChange={(e) => setAiDesc(e.target.value)} rows={2} className={styles.iaTexto} />
            <div className={styles.dos}>
              <Button variant="secondary" icon={<Camera />} onClick={() => camaraRef.current?.click()}>{t("analizar.camara")}</Button>
              <Button variant="secondary" icon={<ImageIcon />} onClick={() => galeriaRef.current?.click()}>{t("analizar.galeria")}</Button>
            </div>
            <Button variant="secondary" icon={<Sparkles />} onClick={analizarConIA} loading={analizando} disabled={!puedeAnalizar || analizando}>
              {analizando ? t("fijas.ia_analizando") : t("fijas.ia_analizar")}
            </Button>
            <div aria-live="polite">{errorIA && <Banner tone="danger">{errorIA}</Banner>}</div>
            <input ref={galeriaRef} type="file" accept="image/*" hidden onChange={(e) => { manejarFoto(e.target.files[0]); e.target.value = ""; }} />
            <input ref={camaraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { manejarFoto(e.target.files[0]); e.target.value = ""; }} />
          </section>

          <TextField label={t("fijas.nombre")} value={form.mealName} placeholder={t("fijas.nombre_ph")}
            onChange={(e) => setForm((f) => ({ ...f, mealName: e.target.value }))} />
          <div className={styles.cuatro}>
            <NumberField label={t("registro.calorias")} unit="kcal" value={form.caloriesKcal} onChange={set("caloriesKcal")} />
            <NumberField label={t("macro.proteina")} unit="g" value={form.proteinG} onChange={set("proteinG")} />
            <NumberField label={t("macro.carbos")} unit="g" value={form.carbohydratesG} onChange={set("carbohydratesG")} />
            <NumberField label={t("macro.grasa")} unit="g" value={form.fatG} onChange={set("fatG")} />
          </div>
        </div>
      </BottomSheet>

      <ConfirmDialog open={!!aQuitar} destructive icon={<Trash2 />} title={t("fijas.borrar_confirm")}
        confirmLabel={t("fijas.quitar")} onCancel={() => setAQuitar(null)}
        onConfirm={() => { const id = aQuitar; setAQuitar(null); quitar(id); }} />
    </div>
  );
}
