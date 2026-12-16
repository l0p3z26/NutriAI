// ═══════════════════════════════════════════════════════
// CATÁLOGO DE COMPONENTES (solo en desarrollo)
// ═══════════════════════════════════════════════════════
// Se abre con  http://localhost:5175/#componentes  (o #boceto-hoy). No entra
// en la versión publicada: main.jsx solo lo carga con import.meta.env.DEV.
import { useState } from "react";
import {
  Camera, Image as ImageIcon, PenLine, Bell, Settings, Trash2, Plus, Info, Search, Inbox, Sparkles, Home, History, ChefHat, MessageCircle,
} from "lucide-react";
import { useIdioma, IDIOMAS } from "../lib/i18n.jsx";
import Button from "../components/ui/Button.jsx";
import IconButton from "../components/ui/IconButton.jsx";
import Card from "../components/ui/Card.jsx";
import ListRow, { ListGroup } from "../components/ui/ListRow.jsx";
import SegmentedControl from "../components/ui/SegmentedControl.jsx";
import Chip from "../components/ui/Chip.jsx";
import TextField from "../components/ui/TextField.jsx";
import TextArea from "../components/ui/TextArea.jsx";
import NumberField from "../components/ui/NumberField.jsx";
import SelectSheet from "../components/ui/SelectSheet.jsx";
import Switch from "../components/ui/Switch.jsx";
import BottomSheet from "../components/ui/BottomSheet.jsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import Toast from "../components/ui/Toast.jsx";
import Banner from "../components/ui/Banner.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import ProgressRing from "../components/ui/ProgressRing.jsx";
import MacroBar from "../components/ui/MacroBar.jsx";
import ConfidenceBadge from "../components/ui/ConfidenceBadge.jsx";
import FoodImage from "../components/ui/FoodImage.jsx";
import TopBar from "../components/ui/TopBar.jsx";
import BottomNav from "../components/ui/BottomNav.jsx";
import MealTypeIcon from "../components/ui/MealTypeIcon.jsx";
import BocetoHoy from "./BocetoHoy.jsx";
import s from "./Catalogo.module.css";

const COLORES = ["bg", "surface-1", "surface-2", "surface-3", "border-subtle", "border-strong", "text-primary", "text-secondary", "text-tertiary", "accent", "protein", "carbs", "fat", "danger", "warning"];

function Seccion({ titulo, nota, children }) {
  return (
    <section className={s.section}>
      <h2 className={s.h}>{titulo}</h2>
      {nota && <p className={s.note}>{nota}</p>}
      {children}
    </section>
  );
}

function Componentes() {
  const [seg, setSeg] = useState("foto");
  const [chips, setChips] = useState(["desayuno"]);
  const [sw, setSw] = useState(true);
  const [txt, setTxt] = useState("");
  const [num, setNum] = useState("150");
  const [nota, setNota] = useState("Con un chorrito de aceite");
  const [modelo, setModelo] = useState("gemini-3.8-flash");
  const [hoja, setHoja] = useState(false);
  const [dialogo, setDialogo] = useState(false);
  const [toast, setToast] = useState(false);
  const [nav, setNav] = useState("hoy");
  const { idioma, setIdioma } = useIdioma();

  return (
    <div className={s.wrap}>
      <Seccion titulo="Idioma" nota="Para revisar cortes de texto en los 5 idiomas.">
        <div className={s.row}>
          {IDIOMAS.map((l) => (
            <Chip key={l.code} selected={idioma === l.code} onClick={() => setIdioma(l.code)}>{l.nombre}</Chip>
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Color" nota="Tokens semánticos de src/styles/tokens.css">
        <div className={s.grid} style={{ gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))" }}>
          {COLORES.map((c) => (
            <div key={c} className={s.swatch}><span className={s.chipColor} style={{ background: `var(--${c})` }} />--{c}</div>
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Tipografía">
        <div className={s.col}>
          <span className="t-display tabular">1.320</span>
          <span className="t-title-1">Título de pantalla</span>
          <span className="t-title-2">Título de sección</span>
          <span className="t-body">Texto normal: frases cortas y claras.</span>
          <span className="t-body-strong">Salmón a la plancha con quinoa</span>
          <span className="t-label">Etiqueta o botón pequeño</span>
          <span className="t-caption t-secondary">Metadato · 14:05 · 585 kcal</span>
        </div>
      </Seccion>

      <Seccion titulo="Button" nota="primary · secondary · ghost · destructive; md (48) y lg (56); con icono, cargando y deshabilitado. La fila de abajo fuerza el foco visible y la de pulsado simula la presión.">
        <div className={s.row}>
          <Button icon={<Camera />}>Hacer foto</Button>
          <Button variant="secondary" icon={<ImageIcon />}>Galería</Button>
          <Button variant="ghost" icon={<PenLine />}>Escribir</Button>
          <Button variant="destructive" icon={<Trash2 />}>Eliminar</Button>
        </div>
        <div className={s.row}>
          <Button size="lg">Analizar</Button>
          <Button size="lg" loading>Analizando</Button>
          <Button disabled>Deshabilitado</Button>
          <Button variant="secondary" disabled>Deshabilitado</Button>
        </div>
        <div className={`${s.row} ${s.forceFocus}`}><Button>Foco</Button><Button variant="secondary">Foco</Button></div>
        <div className={`${s.row} ${s.pressed}`}><Button>Pulsado</Button><Button variant="secondary">Pulsado</Button></div>
        <Button fullWidth size="lg" icon={<Sparkles />}>Ancho completo</Button>
      </Seccion>

      <Seccion titulo="IconButton">
        <div className={s.row}>
          <IconButton icon={<Bell />} label="Avisos" badge />
          <IconButton icon={<Settings />} label="Ajustes" variant="filled" />
          <IconButton icon={<Plus />} label="Añadir" disabled />
          <span className={s.forceFocus}><IconButton icon={<Search />} label="Buscar" /></span>
        </div>
      </Seccion>

      <Seccion titulo="Card y ListRow">
        <div className={s.grid}>
          <Card><p className="t-body-strong">Tarjeta</p><p className="t-label t-secondary">Superficie 1 con borde.</p></Card>
          <Card onClick={() => {}}><p className="t-body-strong">Tarjeta pulsable</p><p className="t-label t-secondary">Toda la tarjeta es un botón.</p></Card>
          <Card tone="accent"><p className="t-body-strong">Tarjeta acento</p></Card>
        </div>
        <ListGroup title="Grupo de ajustes">
          <ListRow icon={<Bell />} title="Notificaciones" subtitle="Recordatorios de comida" chevron onClick={() => {}} />
          <ListRow icon={<Settings />} title="Idioma" trailing="Español" chevron onClick={() => {}} />
          <Switch label="Resumen diario del entrenador" description="Cada noche a las 21:30" checked={sw} onChange={setSw} />
          <ListRow icon={<Trash2 />} title="Borrar todos los datos" destructive onClick={() => {}} />
        </ListGroup>
      </Seccion>

      <Seccion titulo="SegmentedControl y Chip">
        <SegmentedControl label="Modo" value={seg} onChange={setSeg}
          options={[{ value: "foto", label: "Foto", icon: <Camera /> }, { value: "texto", label: "Texto", icon: <PenLine /> }]} />
        <div className={s.row}>
          {["desayuno", "comida", "merienda", "cena", "postre"].map((tp) => (
            <Chip key={tp} icon={<MealTypeIcon type={tp} />} selected={chips.includes(tp)}
              onClick={() => setChips((c) => (c.includes(tp) ? c.filter((x) => x !== tp) : [...c, tp]))}>{tp}</Chip>
          ))}
          <Chip disabled>Deshabilitado</Chip>
        </div>
      </Seccion>

      <Seccion titulo="Campos">
        <div className={s.grid}>
          <TextField label="Nombre" placeholder="Ej.: Tortilla de patatas" value={txt} onChange={(e) => setTxt(e.target.value)} hint="Como lo llamarías tú." />
          <TextField label="Clave de Gemini" value="AIza-no-valida" onChange={() => {}} error="La clave no es válida. Revisa que esté completa." />
          <TextField label="Deshabilitado" value="No editable" disabled onChange={() => {}} />
          <NumberField label="Cantidad" unit="g" value={num} onChange={setNum} stepper step={10} min={0} />
          <NumberField label="Calorías" unit="kcal" value="" onChange={() => {}} placeholder="Ej.: 450" />
          <SelectSheet label="Modelo" value={modelo} onChange={setModelo}
            options={[{ value: "gemini-3.8-flash", label: "Gemini 3.8 Flash", description: "Recomendado" }, { value: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen" }, { value: "gemini-3.6-flash", label: "Gemini 3.6 Flash" }]} />
        </div>
        <TextArea label="Nota" value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} hint="Opcional." />
      </Seccion>

      <Seccion titulo="Hojas, diálogo y aviso">
        <div className={s.row}>
          <Button variant="secondary" onClick={() => setHoja(true)}>Abrir hoja</Button>
          <Button variant="secondary" onClick={() => setDialogo(true)}>Abrir confirmación</Button>
          <Button variant="secondary" onClick={() => setToast(true)}>Mostrar aviso</Button>
        </div>
        <BottomSheet open={hoja} onClose={() => setHoja(false)} title="Salmón a la plancha"
          footer={<><Button fullWidth onClick={() => setHoja(false)}>Guardar</Button><Button fullWidth variant="ghost" onClick={() => setHoja(false)}>Cancelar</Button></>}>
          <p className="t-body t-secondary">Contenido de la hoja: detalle, edición o lista de opciones.</p>
        </BottomSheet>
        <ConfirmDialog open={dialogo} destructive icon={<Trash2 />} title="¿Reiniciar el día?"
          message="Se borrarán las 3 comidas de hoy. Podrás deshacerlo justo después." confirmLabel="Reiniciar"
          onCancel={() => setDialogo(false)} onConfirm={() => { setDialogo(false); setToast(true); }} />
        <Toast open={toast} message="Día reiniciado" actionLabel="Deshacer" onAction={() => setToast(false)} onClose={() => setToast(false)} withNav={false} />
      </Seccion>

      <Seccion titulo="Banner">
        <Banner tone="info" title="Estimación aproximada">Pesa la comida o añade detalles para afinar.</Banner>
        <Banner tone="warning" title="Sin conexión" action={<Button size="md" variant="secondary">Reintentar</Button>}>No se ha perdido nada de lo que has escrito.</Banner>
        <Banner tone="danger" title="Cuota agotada">Tus claves no tienen cuota ahora. Añade otra o espera unos minutos.</Banner>
        <Banner tone="success" title="Comida guardada" onDismiss={() => {}} />
      </Seccion>

      <Seccion titulo="EmptyState y Skeleton">
        <div className={s.grid}>
          <Card><EmptyState icon={<Inbox />} title="Aún no hay comidas" action={<Button icon={<Camera />}>Analizar una comida</Button>}>Analiza tu primera comida para empezar.</EmptyState></Card>
          <Card><div className={s.col}><Skeleton variant="circle" /><Skeleton lines={3} /><Skeleton variant="rect" /></div></Card>
        </div>
      </Seccion>

      <Seccion titulo="ProgressRing, MacroBar y ConfidenceBadge">
        <div className={s.row}>
          <ProgressRing value={950} max={2270} size={180} label="950 de 2270 kcal">
            <span className="t-title-1 tabular">1.320</span><span className="t-caption t-secondary">kcal restantes</span>
          </ProgressRing>
          <ProgressRing value={2520} max={2270} size={180} label="2520 de 2270 kcal">
            <span className="t-title-1 tabular" style={{ color: "var(--warning)" }}>+250</span><span className="t-caption t-secondary">por encima</span>
          </ProgressRing>
          <ProgressRing value={0} max={2270} size={120} label="0 kcal"><span className="t-title-2 tabular">2.270</span></ProgressRing>
        </div>
        <div className={s.grid}>
          <MacroBar macro="protein" label="Proteína" value={59} target={160} />
          <MacroBar macro="carbs" label="Carbohidratos" value={90} target={288} />
          <MacroBar macro="fat" label="Grasa" value={61} target={53} detail="8 g por encima" />
        </div>
        <div className={s.row}><ConfidenceBadge level="high" /><ConfidenceBadge level="medium" /><ConfidenceBadge level="low" /></div>
      </Seccion>

      <Seccion titulo="FoodImage">
        <div className={s.row}>
          <FoodImage size={56} rounded="md" />
          <FoodImage size={56} rounded="md" icon={<MealTypeIcon type="desayuno" />} />
          <FoodImage size={56} rounded="md" src="/ruta-que-no-existe.jpg" alt="Foto rota" />
          <div style={{ width: 200 }}><FoodImage src="/splash-icon.png" alt="Ejemplo" /></div>
        </div>
      </Seccion>

      <Seccion titulo="TopBar y BottomNav">
        <Card padding="none">
          <TopBar title="Hoy" subtitle="miércoles, 16 de diciembre" sticky={false}
            actions={<><IconButton icon={<Bell />} label="Avisos" badge /><IconButton icon={<Settings />} label="Perfil" variant="filled" /></>} />
        </Card>
        <Card padding="none"><TopBar title="Resultado" onBack={() => {}} sticky={false} /></Card>
        <div style={{ position: "relative", height: 96, overflow: "hidden", transform: "translateZ(0)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-subtle)" }}>
          <BottomNav label="Principal" active={nav} onChange={setNav} items={[
            { id: "hoy", label: "Hoy", icon: <Home /> },
            { id: "historial", label: "Historial", icon: <History /> },
            { id: "analizar", label: "Analizar", icon: <Camera />, primary: true },
            { id: "recetas", label: "Recetas", icon: <ChefHat /> },
            { id: "entrenador", label: "Entrenador", icon: <MessageCircle />, badge: true },
          ]} />
        </div>
        <p className={s.note}><Info size={12} style={{ display: "inline", verticalAlign: "-2px" }} /> En escritorio (≥ 900 px) la barra pasa a raíl lateral.</p>
      </Seccion>
    </div>
  );
}

export default function Catalogo() {
  const [vista, setVista] = useState(location.hash.includes("boceto") ? "hoy" : "componentes");
  const cambiar = (v) => { setVista(v); history.replaceState(null, "", v === "hoy" ? "#boceto-hoy" : "#componentes"); };
  return (
    <div className={s.page}>
      <div className={s.tabs}>
        <Chip selected={vista === "componentes"} onClick={() => cambiar("componentes")}>Componentes</Chip>
        <Chip selected={vista === "hoy"} onClick={() => cambiar("hoy")}>Boceto de Hoy</Chip>
      </div>
      {vista === "hoy" ? <BocetoHoy /> : <Componentes />}
    </div>
  );
}
