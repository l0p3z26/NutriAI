// Boceto de Hoy con datos inventados (solo desarrollo).
import { useState } from "react";
import { Home, History, Camera, ChefHat, MessageCircle } from "lucide-react";
import { useT } from "../lib/i18n.jsx";
import AppShell from "../components/ui/AppShell.jsx";
import BottomNav from "../components/ui/BottomNav.jsx";
import Toast from "../components/ui/Toast.jsx";
import Chip from "../components/ui/Chip.jsx";
import HoyVista from "../components/screens/hoy/HoyVista.jsx";

const hoyA = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.toISOString(); };
const BASE = [
  { id: "1", createdAt: hoyA(8, 15), mealType: "desayuno", mealName: "Tostadas con aguacate y huevo", caloriesKcal: 420, proteinG: 18, carbohydratesG: 38, fatG: 22, confidence: "high", userNote: "Pan integral", satiety: "bien" },
  { id: "2", createdAt: hoyA(14, 5), mealType: "comida", mealName: "Pollo al curry con arroz basmati", caloriesKcal: 690, proteinG: 45, carbohydratesG: 78, fatG: 19, confidence: "medium" },
  { id: "3", createdAt: hoyA(17, 40), mealType: "merienda", mealName: "Yogur griego con nueces y miel", caloriesKcal: 260, proteinG: 14, carbohydratesG: 12, fatG: 17, confidence: "high" },
];
const CENA = { id: "4", createdAt: hoyA(21, 10), mealType: "cena", mealName: "Hamburguesa con patatas fritas y refresco", caloriesKcal: 1150, proteinG: 48, carbohydratesG: 96, fatG: 62, confidence: "low" };
const OBJ = { caloriesKcal: 2270, proteinG: 160, carbohydratesG: 288, fatG: 53 };

export default function BocetoHoy() {
  const t = useT();
  const [variante, setVariante] = useState("normal");
  const [comidas, setComidas] = useState(BASE);
  const [toast, setToast] = useState(null);
  const ver = (v) => { setVariante(v); setComidas(v === "vacio" ? [] : v === "superado" ? [...BASE, CENA] : BASE); };
  const items = [
    { id: "hoy", label: t("nav.hoy"), icon: <Home /> },
    { id: "historial", label: t("nav.historial"), icon: <History /> },
    { id: "analizar", label: t("nav.analizar"), icon: <Camera />, primary: true },
    { id: "recetas", label: t("nav.recetas"), icon: <ChefHat /> },
    { id: "entrenador", label: t("nav.entrenador"), icon: <MessageCircle /> },
  ];
  return (
    <AppShell nav={<BottomNav label={t("nav.principal")} items={items} active="hoy" onChange={() => {}} />}>
      <div style={{ display: "flex", gap: "var(--space-2)", padding: "var(--space-2) var(--margin-x) 0", flexWrap: "wrap", maxWidth: "var(--content-max)", margin: "0 auto" }}>
        {["normal", "superado", "vacio"].map((v) => <Chip key={v} selected={variante === v} onClick={() => ver(v)}>{v}</Chip>)}
      </div>
      <HoyVista objetivos={OBJ} comidas={comidas} coachNoLeido hayFrecuentesSinConfigurar
        onAnalizar={() => {}} onAvisos={() => {}} onPerfil={() => {}} onFrecuentes={() => {}}
        onEliminar={(id) => { const prev = comidas; setComidas((c) => c.filter((m) => m.id !== id)); setToast({ msg: t("deshacer.comida"), prev }); }}
        onReiniciar={() => { const prev = comidas; setComidas([]); setToast({ msg: t("deshacer.dia"), prev }); }}
        onFeedback={(id, v) => setComidas((c) => c.map((m) => (m.id === id ? { ...m, satiety: v } : m)))} />
      <Toast open={!!toast} message={toast?.msg} actionLabel={t("comun.deshacer")}
        onAction={() => { setComidas(toast.prev); setToast(null); }} onClose={() => setToast(null)} />
    </AppShell>
  );
}
