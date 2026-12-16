import styles from "./BottomNav.module.css";

// Navegación principal. items: [{ id, label, icon, badge?, primary? }]
// El elemento `primary` (Analizar) se destaca en el centro.
export default function BottomNav({ items, active, onChange, label }) {
  return (
    <nav className={`${styles.nav} nai-ocultar-teclado`} aria-label={label}>
      <ul className={styles.list}>
        {items.map((it) => {
          const actual = it.id === active;
          return (
            <li key={it.id} className={styles.li}>
              <button type="button" onClick={() => onChange?.(it.id)} aria-current={actual ? "page" : undefined}
                className={[styles.item, it.primary && styles.primary, actual && styles.active].filter(Boolean).join(" ")}>
                <span className={styles.iconWrap} aria-hidden="true">
                  {it.icon}
                  {it.badge && <span className={styles.badge} />}
                </span>
                <span className={styles.label}>{it.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
