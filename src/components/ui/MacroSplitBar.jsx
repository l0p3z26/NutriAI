import { useT } from "../../lib/i18n.jsx";
import Contador from "./Contador.jsx";
import styles from "./MacroSplitBar.module.css";

// Reparto de las calorías entre proteína, carbohidratos y grasa (4/4/9 kcal/g).
// La barra es decorativa; la leyenda y el aria-label dan los números.
export default function MacroSplitBar({ protein = 0, carbs = 0, fat = 0 }) {
  const t = useT();
  const k = [Math.max(0, protein) * 4, Math.max(0, carbs) * 4, Math.max(0, fat) * 9];
  const total = k[0] + k[1] + k[2];
  const pct = k.map((v) => (total ? Math.round((v / total) * 100) : 0));
  const r = (n) => Math.round(Number(n) || 0);
  const items = [
    { cls: styles.p, label: t("macro.proteina"), g: r(protein), pct: pct[0] },
    { cls: styles.c, label: t("macro.carbos"), g: r(carbs), pct: pct[1] },
    { cls: styles.f, label: t("macro.grasa"), g: r(fat), pct: pct[2] },
  ];
  return (
    <div className={styles.wrap}>
      <div className={styles.bar} role="img" aria-label={t("resultado.reparto", { p: pct[0], c: pct[1], g: pct[2] })}>
        {total > 0 && items.map((it, i) => <span key={i} className={it.cls} style={{ flexGrow: k[i] }} />)}
      </div>
      <ul className={styles.legend}>
        {items.map((it, i) => (
          <li key={i} className={styles.item}>
            <span className={`${styles.dot} ${it.cls}`} aria-hidden="true" />
            <span className={styles.grams}><Contador valor={it.g} /> g</span>
            <span className={styles.label}>{it.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
