import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import styles from "./Disclosure.module.css";

// Sección plegable ("Añadir detalles", "Más detalles"…). Botón con
// aria-expanded; el contenido solo se pinta abierto (fuera del foco al cerrar).
// Con `open` + `onToggle` funciona controlado; si no, guarda su propio estado.
export default function Disclosure({ title, subtitle, icon, defaultOpen = false, open, onToggle, children, className = "" }) {
  const [interno, setInterno] = useState(defaultOpen);
  const abierto = open ?? interno;
  const setAbierto = (f) => { const v = typeof f === "function" ? f(abierto) : f; if (open === undefined) setInterno(v); onToggle?.(v); };
  const id = useId();
  return (
    <div className={[styles.wrap, abierto && styles.open, className].filter(Boolean).join(" ")}>
      <button type="button" className={styles.head} aria-expanded={abierto} aria-controls={id} onClick={() => setAbierto((v) => !v)}>
        {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
        <span className={styles.titles}>
          <span className={styles.title}>{title}</span>
          {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
        </span>
        <ChevronDown className={styles.chevron} aria-hidden="true" />
      </button>
      {abierto && <div id={id} className={`${styles.body} nai-entra`}>{children}</div>}
    </div>
  );
}
