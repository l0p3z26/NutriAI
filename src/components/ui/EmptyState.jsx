import styles from "./EmptyState.module.css";

// Estado vacío: icono, título, explicación y acción opcional.
export default function EmptyState({ icon, title, children, action, compact = false, className = "" }) {
  return (
    <div className={[styles.empty, compact && styles.compact, className].filter(Boolean).join(" ")}>
      {icon && <div className={styles.icon} aria-hidden="true">{icon}</div>}
      <p className={styles.title}>{title}</p>
      {children && <div className={styles.text}>{children}</div>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
