import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useAtras } from "../../lib/back.jsx";
import { usePresencia } from "../../lib/motion.js";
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
  const { visible, saliendo } = usePresencia(open);
  const ultimo = useRef(null);
  if (open) ultimo.current = { title, message, confirmLabel, cancelLabel, destructive, icon };
  const c = open ? { title, message, confirmLabel, cancelLabel, destructive, icon } : (ultimo.current || {});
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

  if (!visible) return null;
  return createPortal(
    <div className={[styles.root, saliendo && styles.saliendo].filter(Boolean).join(" ")} inert={saliendo || undefined}>
      <div className={styles.scrim} onClick={saliendo ? undefined : onCancel} aria-hidden="true" />
      <div ref={panel} className={styles.panel} role="alertdialog" aria-modal="true" aria-labelledby={`${id}-t`} aria-describedby={c.message ? `${id}-m` : undefined}>
        {c.icon && <div className={[styles.icon, c.destructive && styles.iconDanger].filter(Boolean).join(" ")} aria-hidden="true">{c.icon}</div>}
        <h2 id={`${id}-t`} className={styles.title}>{c.title}</h2>
        {c.message && <p id={`${id}-m`} className={styles.message}>{c.message}</p>}
        <div className={styles.actions}>
          <Button ref={cancelar} variant="secondary" onClick={onCancel} fullWidth>{c.cancelLabel || t("comun.cancelar")}</Button>
          <Button ref={confirmar} variant={c.destructive ? "destructive" : "primary"} onClick={onConfirm} loading={loading} fullWidth>{c.confirmLabel}</Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
