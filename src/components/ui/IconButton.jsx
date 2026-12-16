import styles from "./IconButton.module.css";

// Botón solo con icono (48×48). `label` es obligatorio: es lo que oye el lector
// de pantalla. `badge` pinta un punto (p. ej. avisos sin leer).
export default function IconButton({ icon, label, variant = "ghost", badge = false, className = "", type = "button", ...rest }) {
  return (
    <button type={type} aria-label={label} title={label}
      className={[styles.btn, styles[variant], className].filter(Boolean).join(" ")} {...rest}>
      <span className={styles.icon} aria-hidden="true">{icon}</span>
      {badge && <span className={styles.badge} aria-hidden="true" />}
    </button>
  );
}
