import { useId } from "react";
import { useT } from "../../lib/i18n.jsx";
import styles from "./SatietyPicker.module.css";

// Valoración de saciedad tras una comida (hambre / normal / bien / lleno).
// Mismos valores guardados que antes. Grupo de opciones accesible.
const OPCIONES = ["hambre", "normal", "bien", "lleno"];

export default function SatietyPicker({ value, onChange }) {
  const t = useT();
  const id = useId();
  return (
    <div className={styles.wrap}>
      <span id={id} className={styles.label}>{t("saciedad.pregunta")}</span>
      <div role="radiogroup" aria-labelledby={id} className={styles.group}>
        {OPCIONES.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={value === o}
            className={[styles.opt, value === o && styles.on].filter(Boolean).join(" ")} onClick={() => onChange?.(o)}>
            {t(`saciedad.${o}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
