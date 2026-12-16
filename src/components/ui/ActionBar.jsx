import styles from "./ActionBar.module.css";

// Barra de acción fija abajo (Analizar, Guardar…). Con `withNav` se coloca
// encima de la barra de navegación. La pantalla debe dejar sitio debajo con
// la clase de espacio `ActionBar.espacio`.
export default function ActionBar({ children, withNav = false }) {
  return <div className={[styles.bar, withNav && styles.withNav, "nai-barra-accion"].filter(Boolean).join(" ")}>{children}</div>;
}
export const espacioActionBar = styles.espacio;
