import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useAtras } from "../../lib/back.jsx";
import { useT } from "../../lib/i18n.jsx";
import { atraparFoco } from "./BottomSheet.jsx";
import Button from "./Button.jsx";
import styles from "./ConfirmDialog.module.css";

// Sustituye a window.confirm. El foco empieza en "Cancelar" (lo seguro) cuando
// la acción es destructiva. Escape, el fondo y el gesto atrás cancelan.
export default function ConfirmDialog({
  open, title, message, confirmLabel, cancelLabel, destructive = false, loading = false, onConfirm, onCancel, icon,
}) {
  const t = useT();
  const id = useId();
  const panel = useRef(null);
  const cancelar = useRef(null);
  const confirmar = useRef(null);
  const previo = useRef(null);

  const cancelarRef = useRef(onCancel);
  cancelarRef.current = onCancel;
  useAtras(() => { if (!open) return false; onCancel?.(); return true; });

  useEffect(() => {
    if (!open) return;
    previo.current = document.activeElement;
    (destructive ? cancelar.current : confirmar.current)?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); cancelarRef.current?.(); }
      if (e.key === "Tab") atraparFoco(e, panel.current);
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); previo.current?.focus?.({ preventScroll: true }); };
  }, [open, destructive]);

  if (!open) return null;
  return createPortal(
    <div className={styles.root}>
      <div className={styles.scrim} onClick={onCancel} aria-hidden="true" />
      <div ref={panel} className={styles.panel} role="alertdialog" aria-modal="true" aria-labelledby={`${id}-t`} aria-describedby={message ? `${id}-m` : undefined}>
        {icon && <div className={[styles.icon, destructive && styles.iconDanger].filter(Boolean).join(" ")} aria-hidden="true">{icon}</div>}
        <h2 id={`${id}-t`} className={styles.title}>{title}</h2>
        {message && <p id={`${id}-m`} className={styles.message}>{message}</p>}
        <div className={styles.actions}>
          <Button ref={cancelar} variant="secondary" onClick={onCancel} fullWidth>{cancelLabel || t("comun.cancelar")}</Button>
          <Button ref={confirmar} variant={destructive ? "destructive" : "primary"} onClick={onConfirm} loading={loading} fullWidth>{confirmLabel}</Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
