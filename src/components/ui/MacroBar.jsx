import { useContador } from "../../lib/motion.js";
import styles from "./MacroBar.module.css";

// Barra de un macro: nombre, consumido / objetivo y barra de color.
// macro: "protein" | "carbs" | "fat" (elige el color). `unit` por defecto "g".
// La barra se llena y el número cuenta al aparecer (desde `from`) y al cambiar.
// La barra se mueve con transform (no con width) para ir fluida en el móvil.
export default function MacroBar({ macro = "protein", label, value = 0, target = 0, unit = "g", detail, compact = false, stacked = false, from = 0 }) {
  const v = Math.round(Number(value) || 0);
  const tg = Math.round(Number(target) || 0);
  const anim = useContador(Number(value) || 0, { desde: from });
  const ratio = tg > 0 ? anim / tg : 0;
  const pasado = tg > 0 && v / tg > 1;
  return (
    <div className={[styles.macro, styles[macro], compact && styles.compact, stacked && styles.stacked].filter(Boolean).join(" ")}>
      <div className={styles.head}>
        <span className={styles.label}><span className={styles.dot} aria-hidden="true" />{label}</span>
        {/* La cifra final la da la barra (aria-valuetext); el número que cuenta se oculta al lector. */}
        <span className={styles.values} aria-hidden="true">
          <strong>{Math.round(anim)}</strong><span className={styles.target}> / {tg} {unit}</span>
          {stacked && pasado && <span className={styles.exceso}>+{v - tg}</span>}
        </span>
      </div>
      <div className={styles.track} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={tg} aria-valuenow={v}
        aria-valuetext={`${v} / ${tg} ${unit}`}>
        <span className={[styles.fill, pasado && styles.over].filter(Boolean).join(" ")}
          style={{ transform: `translateX(${(Math.min(1, Math.max(0, ratio)) - 1) * 100}%)` }} />
      </div>
      {detail && <span className={[styles.detail, stacked && styles.soloLector].filter(Boolean).join(" ")}>{detail}</span>}
    </div>
  );
}
