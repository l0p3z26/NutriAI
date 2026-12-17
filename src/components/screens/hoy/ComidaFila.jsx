// Fila densa de una comida: foto (o icono del tipo), nombre, kcal; hora y
// macros debajo. `nueva`: recién guardada (destello y, si tiene foto y se sabe
// de dónde viene, la foto vuela hasta aquí desde el Resultado).
import { useLayoutEffect, useRef } from "react";
import { useT, useIdioma } from "../../../lib/i18n.jsx";
import { volarFoto } from "../../../lib/motion.js";
import FoodImage from "../../ui/FoodImage.jsx";
import MealTypeIcon from "../../ui/MealTypeIcon.jsx";
import styles from "./HoyVista.module.css";

const r = (n) => (Number.isFinite(Number(n)) ? Math.round(Number(n)) : 0);
// Comidas cuya foto ya ha volado (StrictMode monta dos veces en desarrollo).
const voladas = new Set();

export default function ComidaFila({ comida: m, onClick, nueva = false, vuelo = null }) {
  const t = useT();
  const { locale } = useIdioma();
  const nf = new Intl.NumberFormat(locale);
  const foto = useRef(null);

  useLayoutEffect(() => {
    if (!nueva || !vuelo || !m.foto || voladas.has(m.id)) return;
    voladas.add(m.id);
    volarFoto({ src: m.foto, desde: vuelo, destino: foto.current });
  }, [nueva, vuelo, m.foto, m.id]);

  return (
    <button type="button" className={[styles.fila, nueva && "nai-destacada"].filter(Boolean).join(" ")} onClick={onClick}>
      <FoodImage ref={foto} src={m.foto || undefined} size={44} rounded="md" icon={<MealTypeIcon type={m.mealType} />} />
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
