import { ArrowLeft } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import IconButton from "./IconButton.jsx";
import styles from "./TopBar.module.css";

// Barra superior.
// - Pestañas (sin onBack): título grande a la izquierda, acciones a la derecha.
// - Pantallas secundarias (con onBack): botón atrás siempre en el mismo sitio.
export default function TopBar({ title, subtitle, onBack, backLabel, actions, large = !onBack, sticky = true }) {
  const t = useT();
  return (
    <header className={[styles.bar, large && styles.large, sticky && styles.sticky].filter(Boolean).join(" ")}>
      <div className={styles.inner}>
        {onBack && <IconButton icon={<ArrowLeft />} label={backLabel || t("comun.volver")} onClick={onBack} className={styles.back} />}
        <div className={styles.titles}>
          {subtitle && large && <p className={styles.subtitle}>{subtitle}</p>}
          <h1 className={styles.title}>{title}</h1>
          {subtitle && !large && <p className={styles.subtitleSmall}>{subtitle}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </header>
  );
}
