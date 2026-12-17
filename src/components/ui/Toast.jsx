import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";
import { usePresencia } from "../../lib/motion.js";
import styles from "./Toast.module.css";

// Aviso breve abajo, por encima de la barra. Con `actionLabel` (p. ej. Deshacer)
// muestra un botón. Se cierra solo tras `duration` ms (0 = no se cierra).
// Siempre se pinta el contenedor aria-live para que el lector anuncie el texto.
const ICONOS = { success: CheckCircle2, error: AlertCircle, info: Info };

export default function Toast({ open, message, actionLabel, onAction, onClose, duration = 6000, tone = "info", withNav = true }) {
  const cerrar = useRef(onClose);
  cerrar.current = onClose;
  useEffect(() => {
    if (!open || !duration) return;
    const id = setTimeout(() => cerrar.current?.(), duration);
    return () => clearTimeout(id);
  }, [open, duration, message]);

  // Al cerrarse baja y se desvanece; mientras sale no se lee ni se pulsa.
  const { visible, saliendo } = usePresencia(open);
  const ultimo = useRef(null);
  if (open) ultimo.current = { message, actionLabel, tone };
  const c = open ? { message, actionLabel, tone } : (ultimo.current || {});
  const Icono = ICONOS[c.tone] || Info;
  return createPortal(
    <div className={[styles.region, withNav && styles.withNav].filter(Boolean).join(" ")} role="status" aria-live="polite">
      {visible && (
        <div className={[styles.toast, styles[c.tone], saliendo && styles.saliendo].filter(Boolean).join(" ")} aria-hidden={saliendo || undefined}>
          <Icono className={styles.icon} aria-hidden="true" />
          <span className={styles.message}>{c.message}</span>
          {c.actionLabel && <button type="button" className={styles.action} onClick={onAction} tabIndex={saliendo ? -1 : undefined}>{c.actionLabel}</button>}
        </div>
      )}
    </div>,
    document.body
  );
}
