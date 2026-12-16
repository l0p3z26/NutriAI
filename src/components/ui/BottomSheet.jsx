import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useAtras } from "../../lib/back.jsx";
import { useT } from "../../lib/i18n.jsx";
import IconButton from "./IconButton.jsx";
import styles from "./BottomSheet.module.css";

// Hoja que sube desde abajo (en escritorio, panel centrado). Se cierra con el
// fondo, con Escape y con el gesto atrás de Android. Mueve el foco dentro y lo
// devuelve al cerrar.
export default function BottomSheet({ open, onClose, title, children, footer, dismissible = true, labelledBy }) {
  const t = useT();
  const id = useId();
  const panel = useRef(null);
  const previo = useRef(null);
  const cerrar = useRef(onClose);
  cerrar.current = onClose;

  useAtras(() => {
    if (!open) return false;
    if (dismissible) onClose?.();
    return true;
  });

  useEffect(() => {
    if (!open) return;
    previo.current = document.activeElement;
    // El foco va al panel (o a [data-autofocus]); no a un campo, para no abrir
    // el teclado del móvil sin que el usuario lo pida.
    const enfocable = panel.current?.querySelector("[data-autofocus]");
    (enfocable || panel.current)?.focus({ preventScroll: true });
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape" && dismissible) { e.stopPropagation(); cerrar.current?.(); }
      if (e.key === "Tab") atraparFoco(e, panel.current);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previo.current?.focus?.({ preventScroll: true });
    };
  }, [open, dismissible]);

  if (!open) return null;
  return createPortal(
    <div className={styles.root}>
      <div className={styles.scrim} onClick={dismissible ? onClose : undefined} aria-hidden="true" />
      <div ref={panel} className={styles.panel} role="dialog" aria-modal="true"
        aria-labelledby={labelledBy || (title ? `${id}-t` : undefined)} tabIndex={-1}>
        <div className={styles.handle} aria-hidden="true" />
        {(title || dismissible) && (
          <div className={styles.header}>
            {title && <h2 id={`${id}-t`} className={styles.title}>{title}</h2>}
            {dismissible && <IconButton icon={<X />} label={t("comun.cerrar")} onClick={onClose} data-close className={styles.close} />}
          </div>
        )}
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function atraparFoco(e, cont) {
  if (!cont) return;
  const els = [...cont.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.disabled && el.offsetParent !== null);
  if (!els.length) return;
  const primero = els[0], ultimo = els[els.length - 1];
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
}
