import { useId } from "react";
import { Check } from "lucide-react";
import styles from "./RadioCards.module.css";

// Tarjetas seleccionables (radiogroup) para elegir una opción entre pocas.
// options: [{ value, label, description? }]. Si `label` termina en "(…)", lo de
// dentro del paréntesis se muestra como descripción debajo.
// variant="chips": opciones cortas en fila que se reparten solas (listas largas).
export default function RadioCards({ label, options, value, onChange, columns = 1, variant = "cards", className = "" }) {
  const id = useId();
  return (
    <fieldset className={[styles.grupo, className].filter(Boolean).join(" ")}>
      {label && <legend className={styles.legend} id={`${id}-l`}>{label}</legend>}
      <div className={variant === "chips" ? styles.chips : styles.rejilla} style={{ "--cols": columns }} role="radiogroup" aria-labelledby={label ? `${id}-l` : undefined}>
        {options.map((o) => {
          const activo = o.value === value;
          const m = !o.description && /^(.*?)\s*\((.+)\)$/.exec(o.label);
          const titulo = m ? m[1] : o.label;
          const desc = o.description || (m ? m[2] : null);
          if (variant === "chips") {
            return (
              <button key={o.value} type="button" role="radio" aria-checked={activo}
                className={[styles.chip, activo && styles.activa].filter(Boolean).join(" ")} onClick={() => onChange?.(o.value)}>
                {activo && <Check aria-hidden="true" />}{o.label}
              </button>
            );
          }
          return (
            <button key={o.value} type="button" role="radio" aria-checked={activo}
              className={[styles.tarjeta, activo && styles.activa].filter(Boolean).join(" ")} onClick={() => onChange?.(o.value)}>
              <span className={styles.textos}>
                <span className={styles.titulo}>{titulo}</span>
                {desc && <span className={styles.desc}>{desc}</span>}
              </span>
              <span className={styles.marca} aria-hidden="true">{activo && <Check />}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
