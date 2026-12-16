import styles from "./Skeleton.module.css";

// Hueco animado mientras carga. variant: "text" | "rect" | "circle"
export default function Skeleton({ variant = "text", width, height, lines = 1, className = "" }) {
  if (variant === "text" && lines > 1) {
    return (
      <div className={styles.lines} aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} className={`${styles.sk} ${styles.text}`} style={{ width: i === lines - 1 ? "60%" : "100%" }} />
        ))}
      </div>
    );
  }
  return <span aria-hidden="true" className={[styles.sk, styles[variant], className].filter(Boolean).join(" ")} style={{ width, height }} />;
}
