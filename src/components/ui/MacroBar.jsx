import styles from "./MacroBar.module.css";

// Barra de un macro: nombre, consumido / objetivo y barra de color.
// macro: "protein" | "carbs" | "fat" (elige el color). `unit` por defecto "g".
export default function MacroBar({ macro = "protein", label, value = 0, target = 0, unit = "g", detail, compact = false }) {
  const v = Math.round(Number(value) || 0);
  const tg = Math.round(Number(target) || 0);
  const ratio = tg > 0 ? v / tg : 0;
  const pasado = ratio > 1;
  return (
    <div className={[styles.macro, styles[macro], compact && styles.compact].filter(Boolean).join(" ")}>
      <div className={styles.head}>
        <span className={styles.label}><span className={styles.dot} aria-hidden="true" />{label}</span>
        <span className={styles.values}>
          <strong>{v}</strong><span className={styles.target}> / {tg} {unit}</span>
        </span>
      </div>
      <div className={styles.track} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={tg} aria-valuenow={v}
        aria-valuetext={`${v} / ${tg} ${unit}`}>
        <span className={[styles.fill, pasado && styles.over].filter(Boolean).join(" ")} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
      </div>
      {detail && <span className={styles.detail}>{detail}</span>}
    </div>
  );
}
