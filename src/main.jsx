import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import { IdiomaProvider } from "./lib/i18n.jsx";
import { iniciarTema } from "./lib/tema.js";
import "@fontsource-variable/fraunces/wght.css";
import "@fontsource-variable/figtree/index.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/motion.css";
import "./index.css";

// Catálogo de componentes (solo en desarrollo): #componentes o #boceto-hoy
const Catalogo = import.meta.env.DEV && /^#(componentes|boceto)/.test(location.hash)
  ? lazy(() => import("./dev/Catalogo.jsx")) : null;

iniciarTema();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <IdiomaProvider>
        {Catalogo ? <Suspense fallback={null}><Catalogo /></Suspense> : <App />}
      </IdiomaProvider>
    </ErrorBoundary>
  </StrictMode>
);

// ── Handoff del splash ───────────────────────────────────────────────────────
// El splash nativo (Android) y el splash HTML (index.html) muestran el mismo
// icono sobre #06080F. Cuando React ya ha pintado su primer frame, ocultamos el
// nativo y desvanecemos el HTML: la transición al app es continua, sin negros.
async function ocultarSplashNativo() {
  try {
    const { SplashScreen } = await import("@capacitor/splash-screen");
    await SplashScreen.hide();
  } catch {
    /* Plugin no disponible (web/Electron): no hay splash nativo que ocultar. */
  }
}

function retirarSplashHTML() {
  const splash = document.getElementById("nutriai-splash");
  if (!splash) return;
  splash.classList.add("oculto");
  setTimeout(() => splash.remove(), 400); // tras la transición de opacidad
}

// Doble rAF: garantiza que React haya confirmado el primer render antes de retirar.
requestAnimationFrame(() =>
  requestAnimationFrame(() => {
    ocultarSplashNativo();
    retirarSplashHTML();
  })
);
