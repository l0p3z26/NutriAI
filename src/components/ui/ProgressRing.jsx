import styles from "./ProgressRing.module.css";

// Anillo de progreso (p. ej. kcal del día). Lo que va dentro se pasa como hijos.
// Si value > max, el anillo se llena y la parte que sobra se pinta en `overColor`.
export default function ProgressRing({
  value = 0, max = 1, size = 200, stroke = 14, color = "var(--accent)", overColor = "var(--warning)",
  label, children, className = "",
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = max > 0 ? value / max : 0;
  const base = Math.min(1, Math.max(0, ratio));
  const exceso = Math.min(1, Math.max(0, ratio - 1));
  return (
    <div className={[styles.ring, className].filter(Boolean).join(" ")} style={{ width: size, height: size }}
      role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle className={styles.arc} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - base)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        {exceso > 0 && (
          <circle className={styles.arc} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={overColor} strokeWidth={stroke}
            strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - exceso)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        )}
      </svg>
      <div className={styles.center}>{children}</div>
    </div>
  );
}
