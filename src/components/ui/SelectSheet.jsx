import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import BottomSheet from "./BottomSheet.jsx";
import f from "./Field.module.css";
import styles from "./SelectSheet.module.css";

// Desplegable que abre una hoja con las opciones (más cómodo en móvil que <select>).
// options: [{ value, label, description? }]
export default function SelectSheet({ label, value, options, onChange, placeholder = "", hint, disabled = false, className = "" }) {
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  const actual = options.find((o) => o.value === value);
  return (
    <div className={[f.field, disabled && f.disabled, className].filter(Boolean).join(" ")}>
      {label && <span id={`${id}-l`} className={f.label}>{label}</span>}
      <button type="button" className={`${f.control} ${f.trigger}`} disabled={disabled}
        aria-haspopup="dialog" aria-labelledby={`${id}-l ${id}-v`} onClick={() => setAbierto(true)}>
        <span id={`${id}-v`} className={[f.triggerValue, !actual && f.placeholder].filter(Boolean).join(" ")}>{actual ? actual.label : placeholder}</span>
        <ChevronDown className={f.adorn} aria-hidden="true" />
      </button>
      {hint && <span className={f.hint}>{hint}</span>}
      <BottomSheet open={abierto} onClose={() => setAbierto(false)} title={label}>
        <div role="radiogroup" aria-label={label} className={styles.list}>
          {options.map((o) => {
            const sel = o.value === value;
            return (
              <button key={o.value} type="button" role="radio" aria-checked={sel} data-autofocus={sel || undefined}
                className={[styles.option, sel && styles.selected].filter(Boolean).join(" ")}
                onClick={() => { onChange?.(o.value); setAbierto(false); }}>
                <span className={styles.texts}>
                  <span className={styles.optLabel}>{o.label}</span>
                  {o.description && <span className={styles.optDesc}>{o.description}</span>}
                </span>
                {sel && <Check className={styles.check} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
}
