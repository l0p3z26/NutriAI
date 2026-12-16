import { useId } from "react";
import { AlertCircle } from "lucide-react";
import f from "./Field.module.css";

// Texto largo (notas, descripciones). `maxLength` muestra el contador.
export default function TextArea({ label, hint, error, id, rows = 4, className = "", disabled, value, maxLength, ...rest }) {
  const auto = useId();
  const fid = id || auto;
  const desc = [hint && `${fid}-h`, error && `${fid}-e`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={[f.field, error && f.invalid, disabled && f.disabled, className].filter(Boolean).join(" ")}>
      {label && <label htmlFor={fid} className={f.label}>{label}</label>}
      <div className={`${f.control} ${f.controlArea}`}>
        <textarea id={fid} rows={rows} className={`${f.input} ${f.textarea}`} value={value} maxLength={maxLength}
          aria-invalid={!!error || undefined} aria-describedby={desc} disabled={disabled} {...rest} />
      </div>
      {(error || hint || maxLength) && (
        <div className={f.footer}>
          {error && <span id={`${fid}-e`} className={f.error} role="alert"><AlertCircle aria-hidden="true" />{error}</span>}
          {hint && !error && <span id={`${fid}-h`} className={f.hint}>{hint}</span>}
          {maxLength && <span className={f.count} aria-hidden="true">{(value ?? "").length}/{maxLength}</span>}
        </div>
      )}
    </div>
  );
}
