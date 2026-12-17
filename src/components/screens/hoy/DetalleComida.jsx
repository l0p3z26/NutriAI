// Hoja con el detalle de una comida: foto (si se guardó), tipo, hora, confianza, cifras, nota,
// saciedad y eliminar (la app ofrece "Deshacer" después).
import { Trash2 } from "lucide-react";
import { useT, useIdioma } from "../../../lib/i18n.jsx";
import BottomSheet from "../../ui/BottomSheet.jsx";
import Button from "../../ui/Button.jsx";
import ConfidenceBadge from "../../ui/ConfidenceBadge.jsx";
import FoodImage from "../../ui/FoodImage.jsx";
import MealTypeIcon from "../../ui/MealTypeIcon.jsx";
import SatietyPicker from "../../ui/SatietyPicker.jsx";
import styles from "./HoyVista.module.css";

const r = (n) => (Number.isFinite(Number(n)) ? Math.round(Number(n)) : 0);

export default function DetalleComida({ comida: detalle, onClose, onEliminar, onFeedback }) {
  const t = useT();
  const { locale } = useIdioma();
  const nf = new Intl.NumberFormat(locale);
  return (
    <BottomSheet open={!!detalle} onClose={onClose} title={detalle?.mealName}
      footer={detalle && onEliminar && (
        <Button variant="ghost" icon={<Trash2 />} className={styles.eliminar} fullWidth
          onClick={() => { const id = detalle.id; onClose(); onEliminar(id); }}>
          {t("inicio.eliminar")}
        </Button>
      )}>
      {detalle && (
        <div className={styles.detalle}>
          {detalle.foto && <FoodImage src={detalle.foto} alt={detalle.mealName} ratio="16 / 9" />}
          <div className={styles.detalleMeta}>
            {detalle.mealType && <span className={styles.tipo}><MealTypeIcon type={detalle.mealType} size={16} />{t(`comida.tipo.${detalle.mealType}`)}</span>}
            <span className={styles.metaHora}>{new Date(detalle.createdAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}</span>
            <ConfidenceBadge level={detalle.confidence} />
          </div>
          <div className={styles.detalleCifras}>
            <div className={styles.cifraBox}><strong className={styles.kcalGrande}>{nf.format(r(detalle.caloriesKcal))}</strong><span>kcal</span></div>
            <div className={`${styles.cifraBox} ${styles.p}`}><strong>{r(detalle.proteinG)} g</strong><span>{t("macro.proteina")}</span></div>
            <div className={`${styles.cifraBox} ${styles.c}`}><strong>{r(detalle.carbohydratesG)} g</strong><span>{t("macro.carbos")}</span></div>
            <div className={`${styles.cifraBox} ${styles.g}`}><strong>{r(detalle.fatG)} g</strong><span>{t("macro.grasa")}</span></div>
          </div>
          {detalle.userNote && <p className={styles.nota}>“{detalle.userNote}”</p>}
          {onFeedback && <SatietyPicker value={detalle.satiety} onChange={(v) => onFeedback(detalle.id, v)} />}
        </div>
      )}
    </BottomSheet>
  );
}
