import styles from "./Chip.module.css";

// Chip seleccionable (filtros, tipo de comida, preferencias).
// Con `selected` definido actúa como interruptor (aria-pressed).
export default function Chip({ children, icon, selected, onClick, disabled = false, className = "", ...rest }) {
  const conmutable = selected !== undefined;
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      aria-pressed={conmutable ? !!selected : undefined}
      className={[styles.chip, selected && styles.selected, className].filter(Boolean).join(" ")} {...rest}>
      {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
      <span>{children}</span>
    </button>
  );
}
