import { ChevronRight } from "lucide-react";
import styles from "./ListRow.module.css";

// Fila de lista (Ajustes, Perfil, menús). Con onClick es un botón; `trailing`
// admite un valor, un Switch o nada. `chevron` añade la flecha de navegación.
export default function ListRow({
  icon, title, subtitle, trailing, chevron = false, onClick, destructive = false, as, className = "", ...rest
}) {
  const Tag = as || (onClick ? "button" : "div");
  return (
    <Tag className={[styles.row, onClick && styles.interactive, destructive && styles.destructive, className].filter(Boolean).join(" ")}
      onClick={onClick} {...(Tag === "button" ? { type: "button" } : {})} {...rest}>
      {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
      <span className={styles.texts}>
        <span className={styles.title}>{title}</span>
        {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
      </span>
      {trailing != null && <span className={styles.trailing}>{trailing}</span>}
      {chevron && <ChevronRight className={styles.chevron} aria-hidden="true" />}
    </Tag>
  );
}

// Grupo de filas con título opcional (como en los ajustes de Android/iOS).
export function ListGroup({ title, children, className = "" }) {
  return (
    <section className={[styles.group, className].filter(Boolean).join(" ")}>
      {title && <h2 className={styles.groupTitle}>{title}</h2>}
      <div className={styles.groupBody}>{children}</div>
    </section>
  );
}
