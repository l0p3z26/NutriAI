import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";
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

  const Icono = ICONOS[tone] || Info;
  return createPortal(
    <div className={[styles.region, withNav && styles.withNav].filter(Boolean).join(" ")} role="status" aria-live="polite">
      {open && (
        <div className={[styles.toast, styles[tone]].filter(Boolean).join(" ")}>
          <Icono className={styles.icon} aria-hidden="true" />
          <span className={styles.message}>{message}</span>
          {actionLabel && <button type="button" className={styles.action} onClick={onAction}>{actionLabel}</button>}
        </div>
      )}
    </div>,
    document.body
  );
}
