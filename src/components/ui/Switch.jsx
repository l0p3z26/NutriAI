import { useId } from "react";
import styles from "./Switch.module.css";

// Interruptor accesible (role="switch"). Con `label` se pinta como fila completa;
// sin él, solo el control (pásale aria-label).
export default function Switch({ checked, onChange, label, description, disabled = false, className = "", ...rest }) {
  const id = useId();
  const control = (
    <button type="button" role="switch" aria-checked={!!checked} disabled={disabled}
      aria-labelledby={label ? `${id}-l` : undefined} aria-describedby={description ? `${id}-d` : undefined}
      className={[styles.switch, checked && styles.on].filter(Boolean).join(" ")}
      onClick={() => onChange?.(!checked)} {...rest}>
      <span className={styles.thumb} aria-hidden="true" />
    </button>
  );
  if (!label) return control;
  return (
    <div className={[styles.row, className].filter(Boolean).join(" ")} onClick={(e) => { if (!disabled && e.target === e.currentTarget) onChange?.(!checked); }}>
      <span className={styles.texts}>
        <span id={`${id}-l`} className={styles.label}>{label}</span>
        {description && <span id={`${id}-d`} className={styles.description}>{description}</span>}
      </span>
      {control}
    </div>
  );
}
