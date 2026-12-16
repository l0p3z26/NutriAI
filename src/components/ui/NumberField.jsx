import { useId } from "react";
import { AlertCircle, Minus, Plus } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import f from "./Field.module.css";

// Número con unidad (g, kcal, cm…). El valor es texto (como los campos de hoy),
// para poder dejarlo vacío. `stepper` añade botones − / +.
export default function NumberField({
  label, hint, error, unit, value, onChange, min, max, step = 1, stepper = false,
  id, className = "", disabled, decimal = false, ...rest
}) {
  const t = useT();
  const auto = useId();
  const fid = id || auto;
  const desc = [hint && `${fid}-h`, error && `${fid}-e`, unit && `${fid}-u`].filter(Boolean).join(" ") || undefined;
  const limpiar = (s) => s.replace(decimal ? /[^0-9.,]/g : /[^0-9]/g, "").replace(",", ".");
  const paso = (d) => {
    let n = (Number(value) || 0) + d * step;
    if (min != null) n = Math.max(min, n);
    if (max != null) n = Math.min(max, n);
    onChange?.(String(n));
  };
  return (
    <div className={[f.field, error && f.invalid, disabled && f.disabled, className].filter(Boolean).join(" ")}>
      {label && <label htmlFor={fid} className={f.label}>{label}</label>}
      <div className={f.control}>
        {stepper && (
          <button type="button" className={f.stepper} onClick={() => paso(-1)} disabled={disabled} aria-label={t("comun.disminuir")}>
            <Minus aria-hidden="true" />
          </button>
        )}
        <input id={fid} className={`${f.input} ${f.number}`} type="text" inputMode={decimal ? "decimal" : "numeric"}
          value={value} onChange={(e) => onChange?.(limpiar(e.target.value))}
          aria-invalid={!!error || undefined} aria-describedby={desc} disabled={disabled} {...rest} />
        {unit && <span id={`${fid}-u`} className={f.adorn}>{unit}</span>}
        {stepper && (
          <button type="button" className={f.stepper} onClick={() => paso(1)} disabled={disabled} aria-label={t("comun.aumentar")}>
            <Plus aria-hidden="true" />
          </button>
        )}
      </div>
      {error && <span id={`${fid}-e`} className={f.error} role="alert"><AlertCircle aria-hidden="true" />{error}</span>}
      {hint && !error && <span id={`${fid}-h`} className={f.hint}>{hint}</span>}
    </div>
  );
}
