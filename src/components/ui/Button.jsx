import styles from "./Button.module.css";

// Botón principal de la app.
// variant: "primary" | "secondary" | "ghost" | "destructive"   size: "md" (48) | "lg" (56)
export default function Button({
  children, variant = "primary", size = "md", icon = null, iconRight = null,
  loading = false, disabled = false, fullWidth = false, type = "button", className = "", ...rest
}) {
  return (
    <button
      type={type}
      className={[styles.btn, styles[variant], styles[size], fullWidth && styles.full, className].filter(Boolean).join(" ")}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
      <span className={styles.text}>{children}</span>
      {iconRight && !loading && <span className={styles.icon} aria-hidden="true">{iconRight}</span>}
    </button>
  );
}
