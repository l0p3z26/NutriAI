import styles from "./Card.module.css";

// Superficie agrupadora. Con onClick se vuelve un botón entero (tarjeta pulsable).
// padding: "md" (16) | "lg" (20) | "none"   tone: "default" | "raised" | "accent"
export default function Card({ children, onClick, padding = "md", tone = "default", as, className = "", ...rest }) {
  const Tag = as || (onClick ? "button" : "div");
  const cls = [styles.card, styles[`p-${padding}`], styles[tone], onClick && styles.interactive, className].filter(Boolean).join(" ");
  return (
    <Tag className={cls} onClick={onClick} {...(Tag === "button" ? { type: "button" } : {})} {...rest}>
      {children}
    </Tag>
  );
}
