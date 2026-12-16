import { useId } from "react";
import { AlertCircle } from "lucide-react";
import f from "./Field.module.css";

// Campo de texto con etiqueta visible, ayuda y error accesibles.
export default function TextField({
  label, hint, error, leading, trailing, id, className = "", disabled, ...inputProps
}) {
  const auto = useId();
  const fid = id || auto;
  const desc = [hint && `${fid}-h`, error && `${fid}-e`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={[f.field, error && f.invalid, disabled && f.disabled, className].filter(Boolean).join(" ")}>
      {label && <label htmlFor={fid} className={f.label}>{label}</label>}
      <div className={f.control}>
        {leading && <span className={f.adorn} aria-hidden="true">{leading}</span>}
        <input id={fid} className={f.input} aria-invalid={!!error || undefined} aria-describedby={desc} disabled={disabled} {...inputProps} />
        {trailing && <span className={f.adorn}>{trailing}</span>}
      </div>
      {error && <span id={`${fid}-e`} className={f.error} role="alert"><AlertCircle aria-hidden="true" />{error}</span>}
      {hint && !error && <span id={`${fid}-h`} className={f.hint}>{hint}</span>}
    </div>
  );
}
