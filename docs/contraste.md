# Contraste (WCAG 2.2 AA)

Calculado con la fórmula de luminancia relativa de WCAG sobre los tokens de `src/styles/tokens.css`. Texto normal: 4,5:1. Texto grande, iconos, bordes de campo y anillo de foco: 3:1. Los colores de macros se usan en barras, puntos e iconos (3:1), siempre acompañados del nombre y la cifra en texto.

| Primer plano | Mínimo | --bg | --surface-1 | --surface-2 | --surface-3 |
|---|---|---|---|---|---|
| `--text-primary` | 4.5:1 | 17.80 | 16.52 | 15.14 | 13.48 |
| `--text-secondary` | 4.5:1 | 9.55 | 8.86 | 8.13 | 7.23 |
| `--text-tertiary` | 4.5:1 | 7.05 | 6.54 | 6.00 | 5.34 |
| `--accent (texto)` | 4.5:1 | 12.28 | 11.39 | 10.44 | 9.30 |
| `--protein` | 3:1 | 8.57 | 7.95 | 7.29 | 6.49 |
| `--carbs` | 3:1 | 7.24 | 6.72 | 6.16 | 5.48 |
| `--fat` | 3:1 | 13.88 | 12.88 | 11.80 | 10.51 |
| `--danger (texto)` | 4.5:1 | 7.31 | 6.78 | 6.22 | 5.54 |
| `--warning (texto)` | 4.5:1 | 11.46 | 10.63 | 9.75 | 8.68 |
| `--border-strong (borde de campo)` | 3:1 | 3.90 | 3.62 | 3.32 | 2.95 ✗ |

Sobre fondos de color:

| Par | Contraste | Mínimo |
|---|---|---|
| `--on-accent` sobre `--accent` (botón principal) | 12.28:1 | 4.5:1  |
| `--on-danger` sobre `--danger` (botón destructivo) | 7.31:1 | 4.5:1  |
| `--accent` sobre `--accent-soft` (encima de --bg; insignias, chip activo) | 10.10:1 | 4.5:1  |
| `--accent` sobre `--accent-soft` (encima de --surface-1) | 9.04:1 | 4.5:1  |
| `--text-primary` sobre `--accent-soft` (encima de --surface-1; tarjeta activa) | 13.11:1 | 4.5:1  |
| `--danger` sobre `--danger-soft` (encima de --surface-1) | 5.81:1 | 4.5:1  |
| `--warning` sobre `--warning-soft` (encima de --surface-1) | 8.55:1 | 4.5:1  |
| `--text-primary` sobre `--warning-soft` (encima de --surface-1) | 13.28:1 | 4.5:1  |
| `--focus-ring` sobre `--bg` (anillo de foco) | 12.28:1 | 3:1  |
| `--border-strong` sobre `--surface-2` (borde de campo) | 3.32:1 | 3:1  |

El único valor bajo 3:1 es `--border-strong` sobre `--surface-3`, una combinación que la app no usa: los campos se colocan sobre `--bg` o `--surface-1` (3,90 y 3,62) y su propio fondo es `--surface-2`. El texto mínimo es de 12 px (`--type-caption-size`), comprobado de forma automática en todas las pantallas.
