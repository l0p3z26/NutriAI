import { ShieldCheck, ShieldAlert, ShieldQuestion } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import styles from "./ConfidenceBadge.module.css";

// Confianza del análisis (high | medium | low), con icono además del color.
const MAPA = {
  high: { cls: "high", Icono: ShieldCheck, clave: "conf.alta" },
  medium: { cls: "medium", Icono: ShieldQuestion, clave: "conf.media" },
  low: { cls: "low", Icono: ShieldAlert, clave: "conf.baja" },
};

export default function ConfidenceBadge({ level, className = "" }) {
  const t = useT();
  const m = MAPA[level] ?? MAPA.low;
  return (
    <span className={[styles.badge, styles[m.cls], className].filter(Boolean).join(" ")}>
      <m.Icono aria-hidden="true" />{t(m.clave)}
    </span>
  );
}
