import { useRef } from "react";
import styles from "./SegmentedControl.module.css";

// Selector de una opción entre 2-4 (p. ej. Foto | Texto). Teclado: flechas.
// options: [{ value, label, icon? }]
export default function SegmentedControl({ options, value, onChange, label, className = "" }) {
  const refs = useRef([]);
  const mover = (i, d) => {
    const n = (i + d + options.length) % options.length;
    onChange(options[n].value);
    refs.current[n]?.focus();
  };
  const pos = options.findIndex((o) => o.value === value);
  return (
    <div role="radiogroup" aria-label={label} className={[styles.group, className].filter(Boolean).join(" ")}>
      {/* Fondo de la opción elegida: se desliza de una a otra (solo transform). */}
      {pos >= 0 && <span className={styles.indicador} style={{ "--n": options.length, "--pos": pos }} aria-hidden="true" />}
      {options.map((o, i) => {
        const activo = o.value === value;
        return (
          <button key={o.value} ref={(el) => { refs.current[i] = el; }} type="button" role="radio"
            aria-checked={activo} tabIndex={activo ? 0 : -1}
            className={[styles.item, activo && styles.active].filter(Boolean).join(" ")}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); mover(i, 1); }
              if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); mover(i, -1); }
            }}>
            {o.icon && <span className={styles.icon} aria-hidden="true">{o.icon}</span>}
            <span className={styles.label}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
