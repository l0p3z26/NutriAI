// ═══════════════════════════════════════════════════════
// TEMA · Sistema / Claro / Oscuro
// ═══════════════════════════════════════════════════════
// La elección se guarda en localStorage (síncrono: hay que conocerla antes del
// primer pintado) y se aplica en <html data-theme="light|dark">. El script de
// index.html hace lo mismo antes de que cargue React, para que no haya parpadeo.
// El cambio se aplica al momento, sin confirmar, con un revelado circular
// desde el punto tocado cuando el navegador lo permite.

export const TEMA_KEY = "nai:tema";
export const OPCIONES_TEMA = ["system", "light", "dark"];

const oscuroDelSistema = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;

export function leerTema() {
  try {
    const v = localStorage.getItem(TEMA_KEY);
    return OPCIONES_TEMA.includes(v) ? v : "system";
  } catch { return "system"; }
}

export const temaEfectivo = (eleccion = leerTema()) =>
  eleccion === "system" ? (oscuroDelSistema() ? "dark" : "light") : eleccion;

const COLOR_BARRA = { light: "#F4F6F8", dark: "#0E1116" };

function pintar(eleccion) {
  const efectivo = temaEfectivo(eleccion);
  const raiz = document.documentElement;
  raiz.dataset.theme = efectivo;
  raiz.dataset.temaEleccion = eleccion;
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
  meta.content = COLOR_BARRA[efectivo];
  window.dispatchEvent(new CustomEvent("nai-tema", { detail: { eleccion, efectivo } }));
  return efectivo;
}

// Se llama una vez al arrancar la app (idempotente).
export function iniciarTema() {
  const eleccion = leerTema();
  pintar(eleccion);
  if (typeof matchMedia === "function") {
    matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
      if (leerTema() === "system") pintar("system");
    });
  }
}

// Cambia el tema. `origen` = {x, y} en píxeles de la ventana (punto tocado).
export function cambiarTema(eleccion, origen) {
  if (!OPCIONES_TEMA.includes(eleccion) || eleccion === leerTema()) return;
  try { localStorage.setItem(TEMA_KEY, eleccion); } catch { /* sin almacenamiento: se aplica igualmente */ }
  const reducir = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reducir) { pintar(eleccion); return; }
  const x = origen?.x ?? innerWidth / 2, y = origen?.y ?? 80;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = document.startViewTransition(() => pintar(eleccion));
  vt.ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
    { duration: 600, easing: "cubic-bezier(0.16, 1, 0.3, 1)", pseudoElement: "::view-transition-new(root)" },
  )).catch(() => {});
}

// Alterna claro ⇄ oscuro (botón del encabezado). Si estaba en «sistema», pasa al contrario del actual.
export function alternarTema(origen) {
  cambiarTema(temaEfectivo() === "dark" ? "light" : "dark", origen);
}
