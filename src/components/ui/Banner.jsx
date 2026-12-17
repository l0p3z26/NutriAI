import { AlertTriangle, AlertCircle, Info, CheckCircle2, X } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import styles from "./Banner.module.css";

// Mensaje dentro de la pantalla (avisos, errores, sin conexión, cuota agotada).
// tone: "info" | "warning" | "danger" | "success"
const ICONOS = { info: Info, warning: AlertTriangle, danger: AlertCircle, success: CheckCircle2 };

export default function Banner({ tone = "info", title, children, action, onDismiss, className = "", role }) {
  const t = useT();
  const Icono = ICONOS[tone] || Info;
  return (
    <div className={[styles.banner, styles[tone], "nai-entra", className].filter(Boolean).join(" ")} role={role || (tone === "danger" ? "alert" : undefined)}>
      <Icono className={styles.icon} aria-hidden="true" />
      <div className={styles.body}>
        {title && <p className={styles.title}>{title}</p>}
        {children && <div className={styles.text}>{children}</div>}
        {action && <div className={styles.action}>{action}</div>}
      </div>
      {onDismiss && (
        <button type="button" className={styles.dismiss} onClick={onDismiss} aria-label={t("comun.cerrar")}><X aria-hidden="true" /></button>
      )}
    </div>
  );
}
