import styles from "./AppShell.module.css";

// Esqueleto de la app: contenido + barra de navegación. En móvil la barra va
// abajo; desde 900 px pasa a un raíl lateral y el contenido se centra.
export default function AppShell({ nav, children, wide = false }) {
  return (
    <div className={[styles.shell, nav && styles.withNav].filter(Boolean).join(" ")}>
      {nav}
      <main className={[styles.main, wide && styles.wide].filter(Boolean).join(" ")}>{children}</main>
    </div>
  );
}

// Contenido de una pantalla con márgenes y separación estándar.
export function Screen({ children, className = "", gap = "lg" }) {
  return <div className={[styles.screen, styles[`gap-${gap}`], className].filter(Boolean).join(" ")}>{children}</div>;
}
