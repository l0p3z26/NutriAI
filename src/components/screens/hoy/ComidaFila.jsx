// Fila densa de una comida: icono, nombre, kcal; hora y macros debajo.
// `nueva`: recién guardada (entra con un destello).
import { useT, useIdioma } from "../../../lib/i18n.jsx";
import FoodImage from "../../ui/FoodImage.jsx";
import MealTypeIcon from "../../ui/MealTypeIcon.jsx";
import styles from "./HoyVista.module.css";

const r = (n) => (Number.isFinite(Number(n)) ? Math.round(Number(n)) : 0);

export default function ComidaFila({ comida: m, onClick, nueva = false }) {
  const t = useT();
  const { locale } = useIdioma();
  const nf = new Intl.NumberFormat(locale);
  return (
    <button type="button" className={[styles.fila, nueva && "nai-destacada"].filter(Boolean).join(" ")} onClick={onClick}>
      <FoodImage size={44} rounded="md" icon={<MealTypeIcon type={m.mealType} />} />
      <span className={styles.filaTextos}>
        <span className={styles.filaArriba}>
          <span className={styles.nombre}>{m.mealName}</span>
          <span className={styles.kcal}>{nf.format(r(m.caloriesKcal))} kcal</span>
        </span>
        <span className={styles.filaAbajo}>
          <span>{new Date(m.createdAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}</span>
          <span aria-hidden="true">·</span>
          <span className={styles.macroTxt}>
            <span className={styles.p}>{t("abbr.prot")} {r(m.proteinG)}</span>
            <span className={styles.c}>{t("abbr.carb")} {r(m.carbohydratesG)}</span>
            <span className={styles.g}>{t("abbr.fat")} {r(m.fatG)}</span>
          </span>
        </span>
      </span>
    </button>
  );
}
