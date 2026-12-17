// ═══════════════════════════════════════════════════════
// RECETAS (antes "Crear"): ideas de comidas por preferencias o despensa
// ═══════════════════════════════════════════════════════
// Misma lógica que antes. Tres vistas: formulario (pestaña), ideas (tarjetas
// comparables, toda la tarjeta se puede tocar) y detalle (ingredientes, pasos
// numerados y "Guardar comida" fijo abajo).
import { useState, useRef, useEffect } from "react";
import { ChefHat, Camera, Image as ImageIcon, X, Plus, HeartPulse, RefreshCw } from "lucide-react";
import { useT, useIdioma } from "../../lib/i18n.jsx";
import { crearComidaIA, analizarDespensaIA } from "../../lib/ai.js";
import { comprimirImagen } from "../../lib/image.js";
import { useAtras } from "../../lib/back.jsx";
import { describirError } from "../../lib/errores.js";
import TopBar from "../ui/TopBar.jsx";
import Card from "../ui/Card.jsx";
import Button from "../ui/Button.jsx";
import IconButton from "../ui/IconButton.jsx";
import Chip from "../ui/Chip.jsx";
import SegmentedControl from "../ui/SegmentedControl.jsx";
import SelectSheet from "../ui/SelectSheet.jsx";
import TextArea from "../ui/TextArea.jsx";
import Banner from "../ui/Banner.jsx";
import Skeleton from "../ui/Skeleton.jsx";
import Disclosure from "../ui/Disclosure.jsx";
import ConfidenceBadge from "../ui/ConfidenceBadge.jsx";
import MacroSplitBar from "../ui/MacroSplitBar.jsx";
import ActionBar, { espacioActionBar } from "../ui/ActionBar.jsx";
import styles from "./PantallaCrear.module.css";

// `id` es el valor estable (en español) que se guarda en las exclusiones y se
// envía a la IA; `k` es la clave i18n solo para mostrar la etiqueta traducida.
const CATEGORIAS_INGREDIENTES = [
  { id: "Lácteos",       k: "crear.ing.lacteos",      ocultarEn: ["vegan"] },
  { id: "Marisco",       k: "crear.ing.marisco",      ocultarEn: ["vegan", "vegetarian"] },
  { id: "Cerdo",         k: "crear.ing.cerdo",        ocultarEn: ["vegan", "vegetarian"] },
  { id: "Ternera",       k: "crear.ing.ternera",      ocultarEn: ["vegan", "vegetarian"] },
  { id: "Pollo",         k: "crear.ing.pollo",        ocultarEn: ["vegan", "vegetarian"] },
  { id: "Pescado",       k: "crear.ing.pescado",      ocultarEn: ["vegan", "vegetarian"] },
  { id: "Huevo",         k: "crear.ing.huevo",        ocultarEn: ["vegan"] },
  { id: "Gluten",        k: "crear.ing.gluten" },
  { id: "Picante",       k: "crear.ing.picante" },
  { id: "Frutos secos",  k: "crear.ing.frutos_secos" },
  { id: "Legumbres",     k: "crear.ing.legumbres" },
  { id: "Setas",         k: "crear.ing.setas" },
];

// Sugiere el tipo de comida por defecto según la hora del día.
function tipoComidaPorHora() {
  const h = new Date().getHours();
  return h < 12 ? "desayuno" : h < 19 ? "comida" : "cena";
}

export default function PantallaCrear({ perfil, onGuardarComida }) {
  const t = useT();
  const { locale } = useIdioma();
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const [modo, setModo] = useState("pref");      // "pref" | "despensa"
  const [vista, setVista] = useState("form");    // "form" | "opciones" | "detalle"
  const [tipoComida, setTipoComida] = useState(tipoComidaPorHora());
  const [intensidad, setIntensidad] = useState("ligera");
  const [dietType, setDietType] = useState(perfil?.dietPreference || "none");
  const [exclusiones, setExclusiones] = useState([]);
  const [itemsDespensa, setItemsDespensa] = useState("");
  const [prevDespensa, setPrevDespensa] = useState(null);
  const [b64Despensa, setB64Despensa] = useState(null);
  const [mimeDespensa, setMimeDespensa] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [opciones, setOpciones] = useState([]);
  const [seleccionada, setSeleccionada] = useState(null);
  const galeriaRef = useRef(null);
  const camaraRef = useRef(null);

  // Atrás de Android: cierra sub-vistas antes de salir a Hoy.
  useAtras(() => {
    if (vista === "detalle") { setSeleccionada(null); setVista("opciones"); return true; }
    if (vista === "opciones") { setVista("form"); return true; }
    return false;
  });

  // En las sub-vistas (ideas y detalle) no se muestra la barra inferior del móvil.
  useEffect(() => {
    if (vista === "form") return;
    document.documentElement.dataset.sinBarra = "";
    window.scrollTo(0, 0);
    return () => { delete document.documentElement.dataset.sinBarra; };
  }, [vista]);

  const OPCIONES_DIETA = [
    { value: "none",         label: t("dieta.none_crear") },
    { value: "high_protein", label: t("dieta.high_protein") },
    { value: "low_carb",     label: t("dieta.low_carb") },
    { value: "vegetarian",   label: t("dieta.vegetarian") },
    { value: "vegan",        label: t("dieta.vegan") },
    { value: "other",        label: t("dieta.other") },
  ];
  const TIPOS_COMIDA = [
    { id: "desayuno", label: t("crear.desayuno") },
    { id: "comida",   label: t("crear.comida") },
    { id: "cena",     label: t("crear.cena") },
  ];
  const INTENSIDADES = [
    { id: "ligera", label: t("crear.ligera") },
    { id: "pesada", label: t("crear.pesada") },
  ];

  const categoriasVisibles = CATEGORIAS_INGREDIENTES.filter(c => !c.ocultarEn?.includes(dietType));
  const cambiarDieta = (v) => { setDietType(v); setExclusiones([]); };
  const toggleExclusion = (id) =>
    setExclusiones(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const manejarFotoDespensa = async (f) => {
    if (!f) return;
    setError(null);
    try {
      const { dataUrl, base64, mime } = await comprimirImagen(f);
      setPrevDespensa(dataUrl); setB64Despensa(base64); setMimeDespensa(mime);
    } catch (e) {
      setError({ mensaje: e?.message || t("analizar.err_imagen") });
    }
  };

  const generar = async () => {
    setError(null);
    if (modo === "despensa" && !itemsDespensa.trim() && !b64Despensa) {
      setError({ mensaje: t("crear.despensa_vacia") }); return;
    }
    setCargando(true);
    try {
      const ideas = modo === "despensa"
        ? await analizarDespensaIA(itemsDespensa, b64Despensa, mimeDespensa, perfil)
        : await crearComidaIA({ dietType, exclusiones, tipoComida, intensidad, entrenamiento: perfil?.trainingType });
      if (!ideas || ideas.length === 0) { setError({ mensaje: t("crear.err"), reintentar: true }); return; }
      setOpciones(ideas);
      setSeleccionada(null);
      setVista("opciones");
    } catch (e) {
      const d = describirError(e);
      setError({ titulo: d.titulo, mensaje: d.mensaje || t("crear.err"), reintentar: true });
    } finally {
      setCargando(false);
    }
  };

  const abrirDetalle = (idea) => { setSeleccionada(idea); setVista("detalle"); };
  const guardar = () => { if (seleccionada) onGuardarComida({ ...seleccionada, createdAt: new Date().toISOString() }); };

  const avisoError = error && (
    <Banner tone="danger" title={error.titulo}
      action={error.reintentar && <Button variant="secondary" onClick={generar} loading={cargando}>{t("comun.reintentar")}</Button>}>
      {error.mensaje}
    </Banner>
  );

  // ── Vista 3: DETALLE de la receta seleccionada ──
  if (vista === "detalle" && seleccionada) {
    const a = seleccionada;
    return (
      <div className={styles.pagina} key={vista}>
        <TopBar title={t("crear.opciones_titulo")} onBack={() => { setSeleccionada(null); setVista("opciones"); }} />
        <div className={`${styles.contenido} nai-entra`}>
          <header className={styles.cabecera}>
            <h2 className={styles.nombre}>{a.mealName}</h2>
            <ConfidenceBadge level={a.confidence} />
            {a.summary && <p className={styles.resumen}>{a.summary}</p>}
          </header>

          <Card padding="lg" className={styles.totales}>
            <p className={styles.kcal}><span className={styles.kcalNum}>{nf.format(a.caloriesKcal)}</span> <span className={styles.kcalUd}>kcal</span></p>
            <MacroSplitBar protein={a.proteinG} carbs={a.carbohydratesG} fat={a.fatG} />
          </Card>

          {a.ingredients?.length > 0 && (
            <section aria-labelledby="rec-ing">
              <h3 id="rec-ing" className={styles.h3}>{t("crear.ingredientes")}</h3>
              <ul className={styles.ingredientes}>
                {a.ingredients.map((ing, i) => (
                  <li key={i} className={styles.ingrediente}>
                    <span>{ing.name}</span>
                    {ing.amount && <span className={styles.cantidad}>{ing.amount}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {a.steps?.length > 0 && (
            <section aria-labelledby="rec-pasos">
              <h3 id="rec-pasos" className={styles.h3}>{t("crear.pasos")}</h3>
              <ol className={`${styles.pasos} nai-escalonada`}>
                {a.steps.map((paso, i) => <li key={i} className={styles.paso}><span className={styles.num} aria-hidden="true">{i + 1}</span><span>{paso}</span></li>)}
              </ol>
            </section>
          )}

          {a.healthNotes?.length > 0 && (
            <Disclosure icon={<HeartPulse />} title={t("resultado.notas_salud")}>
              <ul className={styles.notas}>{a.healthNotes.map((n, i) => <li key={i}>{n}</li>)}</ul>
            </Disclosure>
          )}
          <div className={espacioActionBar} />
        </div>
        <ActionBar>
          <Button size="lg" icon={<Plus />} onClick={guardar}>{t("crear.guardar_comida")}</Button>
        </ActionBar>
      </div>
    );
  }

  // ── Vista 2: OPCIONES (varias ideas) ──
  if (vista === "opciones") {
    return (
      <div className={styles.pagina} key={vista}>
        <TopBar title={t("crear.opciones_titulo")} subtitle={t("recetas.opciones_sub")} onBack={() => setVista("form")} />
        <div className={`${styles.contenido} nai-entra`}>
          <ul className={`${styles.ideas} nai-escalonada`}>
            {opciones.map((s) => (
              <li key={s.id}>
                <Card onClick={() => abrirDetalle(s)} className={styles.idea}>
                  <span className={styles.ideaNombre}>{s.mealName}</span>
                  <span className={styles.ideaCifras}>
                    <span className={styles.ideaKcal}>{nf.format(s.caloriesKcal)} kcal</span>
                    <span className={styles.ideaProt}>{t("recetas.proteina", { n: nf.format(s.proteinG) })}</span>
                  </span>
                  {s.summary && <span className={styles.ideaDesc}>{s.summary}</span>}
                </Card>
              </li>
            ))}
          </ul>
          <div aria-live="polite">{avisoError}</div>
          <Button variant="secondary" icon={<RefreshCw />} onClick={generar} loading={cargando} disabled={cargando}>
            {cargando ? t("crear.generando") : t("crear.mas_ideas")}
          </Button>
        </div>
      </div>
    );
  }

  // ── Vista 1: FORMULARIO ──
  return (
    <div className={styles.pagina} key={vista}>
      <TopBar title={t("nav.recetas")} subtitle={t("crear.sub")} />
      <div className={`${styles.contenido} nai-entra`}>
        <SegmentedControl label={t("recetas.modo")} value={modo} onChange={(m) => { setModo(m); setError(null); }}
          options={[{ value: "pref", label: t("recetas.modo_pref") }, { value: "despensa", label: t("recetas.modo_despensa") }]} />

        {modo === "pref" ? (
          <>
            <fieldset className={styles.grupo}>
              <legend className={styles.legend}>{t("crear.tipo_comida")}</legend>
              <div className={styles.chips}>
                {TIPOS_COMIDA.map((o) => <Chip key={o.id} selected={tipoComida === o.id} onClick={() => setTipoComida(o.id)}>{o.label}</Chip>)}
              </div>
            </fieldset>
            <fieldset className={styles.grupo}>
              <legend className={styles.legend}>{t("crear.ligera_pesada")}</legend>
              <div className={styles.chips}>
                {INTENSIDADES.map((o) => <Chip key={o.id} selected={intensidad === o.id} onClick={() => setIntensidad(o.id)}>{o.label}</Chip>)}
              </div>
            </fieldset>
            <SelectSheet label={t("crear.tipo_dieta")} value={dietType} onChange={cambiarDieta} options={OPCIONES_DIETA} />
            <fieldset className={styles.grupo}>
              <legend className={styles.legend}>{t("crear.evitar")}</legend>
              <div className={styles.chips}>
                {categoriasVisibles.map((c) => {
                  const activo = exclusiones.includes(c.id);
                  return (
                    <Chip key={c.id} selected={activo} icon={activo ? <X /> : undefined} onClick={() => toggleExclusion(c.id)}
                      className={activo ? styles.excluido : undefined}>{t(c.k)}</Chip>
                  );
                })}
              </div>
            </fieldset>
          </>
        ) : (
          <div className={styles.grupo}>
            <TextArea label={t("analizar.despensa_label")} value={itemsDespensa} onChange={(e) => setItemsDespensa(e.target.value)}
              placeholder={t("analizar.despensa_ph")} rows={4} hint={t("analizar.despensa_ej")} />
            {!prevDespensa ? (
              <div className={styles.fotoBotones}>
                <Button variant="secondary" icon={<Camera />} onClick={() => camaraRef.current?.click()}>{t("analizar.camara")}</Button>
                <Button variant="secondary" icon={<ImageIcon />} onClick={() => galeriaRef.current?.click()}>{t("analizar.galeria")}</Button>
              </div>
            ) : (
              <div className={styles.fotoMarco}>
                <img src={prevDespensa} alt={t("analizar.alt_despensa")} className={styles.foto} />
                <IconButton variant="filled" icon={<X />} label={t("analizar.quitar_foto")} className={styles.quitar}
                  onClick={() => { setPrevDespensa(null); setB64Despensa(null); setMimeDespensa(null); }} />
              </div>
            )}
            <input ref={galeriaRef} type="file" accept="image/*" hidden onChange={e => { manejarFotoDespensa(e.target.files[0]); e.target.value = ""; }} />
            <input ref={camaraRef} type="file" accept="image/*" capture="environment" hidden onChange={e => { manejarFotoDespensa(e.target.files[0]); e.target.value = ""; }} />
          </div>
        )}

        {cargando && <div className={styles.esqueleto} aria-hidden="true"><Skeleton variant="rect" /><Skeleton variant="rect" /></div>}
        <div aria-live="polite">{avisoError}</div>
        <p className={styles.pie}>{t("crear.footer")}</p>
        <div className={espacioActionBar} />
      </div>
      <ActionBar withNav>
        <Button size="lg" icon={<ChefHat />} onClick={generar} loading={cargando} disabled={cargando}>
          {cargando ? t("crear.generando") : t("crear.generar")}
        </Button>
      </ActionBar>
    </div>
  );
}
