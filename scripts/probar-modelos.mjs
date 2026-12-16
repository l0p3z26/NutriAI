// ═══════════════════════════════════════════════════════
// PRUEBA REAL DE LOS MODELOS DE GEMINI (herramienta de desarrollo)
// ═══════════════════════════════════════════════════════
// Prueba cada modelo de la lista (MODELOS_GEMINI) con una clave real, usando el
// mismo código que la app:
//   · Web/APK (src/lib/*) dentro de un Chrome sin interfaz: validar clave,
//     análisis con foto, análisis por texto, crear recetas, despensa y un
//     mensaje al entrenador.
//   · Escritorio (electron/gemini.js) en Node: foto, texto, recetas y despensa.
//
// Uso (con `npx vite --port 5175` corriendo):
//   node scripts/probar-modelos.mjs [url] [--foto ruta.jpg] [--solo id-modelo] [--via web|escritorio]
//
// - La clave se lee de la variable NAI_CLAVE o de GEMINI_API_KEY en .env; si no
//   hay ninguna, se pide al arrancar, sin mostrarse en pantalla. No se guarda en disco: el perfil de Chrome es temporal
//   y se borra al terminar, y cualquier aparición de la clave en la salida se
//   sustituye por ***.
// - Los datos de perfil y comidas son inventados.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const opcion = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const URL_APP = args.find((a) => /^https?:/.test(a)) || "http://localhost:5175/";
const FOTO = opcion("--foto");
const SOLO = opcion("--solo");
const VIA = opcion("--via");   // "web" o "escritorio" (por defecto, las dos)
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PUERTO = 9334;
const LIMITE = 120000; // máximo por prueba
const PAUSA = 4000;   // entre llamadas, para no chocar con el límite por minuto del nivel gratuito
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Clave (oculta) ────────────────────────────────────────────────────────────
async function pedirClave() {
  if (process.env.NAI_CLAVE) return process.env.NAI_CLAVE.trim();
  // Si no, la de escritorio del archivo .env (GEMINI_API_KEY=...), si la hay.
  try {
    const linea = fs.readFileSync(".env", "utf8").split(/\r?\n/).find((l) => /^\s*GEMINI_API_KEY\s*=/.test(l));
    const v = linea?.split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
    if (v) { console.log("Clave leída de .env (GEMINI_API_KEY)."); return v; }
  } catch { /* sin .env */ }
  if (!process.stdin.isTTY) throw new Error("Sin terminal interactiva: define NAI_CLAVE.");
  process.stdout.write("Pega tu clave de Gemini (no se verá) y pulsa Intro: ");
  return await new Promise((ok) => {
    let s = "";
    process.stdin.setRawMode(true); process.stdin.resume(); process.stdin.setEncoding("utf8");
    const alLeer = (c) => {
      for (const ch of c) {
        if (ch === "\r" || ch === "\n") {
          process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.off("data", alLeer);
          process.stdout.write("\n"); return ok(s.trim());
        }
        if (ch === "\u0003") process.exit(130);
        if (ch === "\u007f" || ch === "\b") s = s.slice(0, -1); else s += ch;
      }
    };
    process.stdin.on("data", alLeer);
  });
}
const CLAVE = await pedirClave();
if (!CLAVE) { console.error("No se ha introducido ninguna clave."); process.exit(1); }
const limpio = (x) => String(x ?? "").split(CLAVE).join("***");
const log = (...a) => console.log(...a.map(limpio));

// ── Datos inventados ──────────────────────────────────────────────────────────
const PERFIL = { birthDate: "1995-04-12", age: 31, sex: "male", heightCm: 178, weightKg: 76, activityLevel: "moderate", trainingType: "strength", goal: "lose_fat", dietType: "none" };
const OBJETIVOS = { caloriesKcal: 2270, proteinG: 160, carbohydratesG: 288, fatG: 53 };
const TEXTO = "Un plato de lentejas con chorizo, un trozo de pan y una manzana";
const DESPENSA = "Huevos, espinacas, queso feta, tomates y pan integral";

// Foto: la indicada con --foto, o un plato dibujado (sirve para comprobar que la
// llamada funciona, no para juzgar la calidad de la estimación).
let fotoB64 = null, fotoMime = "image/jpeg";
if (FOTO) {
  fotoB64 = fs.readFileSync(FOTO).toString("base64");
  fotoMime = /\.png$/i.test(FOTO) ? "image/png" : /\.webp$/i.test(FOTO) ? "image/webp" : "image/jpeg";
}

// ── Chrome sin interfaz + protocolo de DevTools ───────────────────────────────
const perfilTmp = fs.mkdtempSync(path.join(os.tmpdir(), "nai-modelos-"));
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfilTmp}`,
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "about:blank",
], { stdio: "ignore" });

async function urlDepuracion() {
  for (let i = 0; i < 100; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json();
      const p = l.find((x) => x.type === "page");
      if (p) return p.webSocketDebuggerUrl;
    } catch { /* aún arrancando */ }
    await dormir(200);
  }
  throw new Error("Chrome no arrancó");
}
const ws = new WebSocket(await urlDepuracion());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let idSig = 0;
const pendientes = new Map();
const avisos = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pendientes.has(m.id)) {
    const { ok, ko } = pendientes.get(m.id); pendientes.delete(m.id);
    m.error ? ko(new Error(m.error.message)) : ok(m.result);
  } else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "warning") {
    avisos.push(m.params.args.map((a) => a.value ?? "").join(" "));
  }
});
const cdp = (method, params = {}) => new Promise((ok, ko) => { const id = ++idSig; pendientes.set(id, { ok, ko }); ws.send(JSON.stringify({ id, method, params })); });
async function ev(expr) {
  const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split("\n")[0] || r.exceptionDetails.text);
  return r.result.value;
}

// En la página: anota de cada respuesta de Gemini el modelo que respondió, el
// motivo de fin y los tokens (de razonamiento y de respuesta). Solo respuestas.
const ESPIA = `(() => {
  const real = window.fetch.bind(window);
  window.__uso = [];
  window.fetch = async (input, init) => {
    const res = await real(input, init);
    const url = typeof input === "string" ? input : input?.url || "";
    if (url.includes("generativelanguage.googleapis.com")) {
      res.clone().json().then((j) => window.__uso.push({
        modelo: j.modelVersion || "", fin: j.candidates?.[0]?.finishReason || (j.error ? "ERROR " + j.error.code : ""),
        pensar: j.usageMetadata?.thoughtsTokenCount || 0, salida: j.usageMetadata?.candidatesTokenCount || 0,
      })).catch(() => {});
    }
    return res;
  };
})();`;

const resultados = [];
async function paso(modelo, via, nombre, fn) {
  const t0 = Date.now();
  try {
    // Cada prueba empieza con la clave "limpia": si una la marca como agotada o
    // inválida, no arrastra a las siguientes.
    if (via === "web") await ev(`window.__uso = []; __m.clave.setApiKeys([{ key: ${JSON.stringify(CLAVE)}, invalida: false, agotadaHasta: null }]).then(() => true)`);
    const detalle = await Promise.race([fn(), dormir(LIMITE).then(() => { throw new Error(`sin respuesta en ${LIMITE / 1000} s`); })]);
    const uso = via === "web" ? await ev("window.__uso") : [];
    const u = uso.at(-1);
    const extra = u ? ` · respondió ${u.modelo || "?"} · fin ${u.fin} · tokens razonamiento ${u.pensar} / respuesta ${u.salida}` : "";
    const cambio = avisos.splice(0).find((a) => a.includes("saturado"));
    resultados.push({ modelo, via, nombre, ok: true });
    log(`  ✓ ${nombre} (${((Date.now() - t0) / 1000).toFixed(1)} s)${extra}${cambio ? " · ⚠ cambió de modelo por saturación" : ""}\n      ${detalle}`);
  } catch (e) {
    resultados.push({ modelo, via, nombre, ok: false });
    log(`  ✗ ${nombre} (${((Date.now() - t0) / 1000).toFixed(1)} s): ${e.message}`);
  }
  await dormir(PAUSA);
}
const resumenComida = (r) => `${r.mealName} · ${Math.round(r.caloriesKcal)} kcal · P ${Math.round(r.proteinG)} · C ${Math.round(r.carbohydratesG)} · G ${Math.round(r.fatG)} · confianza ${r.confidence} · ${r.detectedFoods?.length ?? 0} alimentos`;

try {
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Page.addScriptToEvaluateOnNewDocument", { source: ESPIA });
  // App sin datos (pantalla de bienvenida): no hace llamadas a la IA por su cuenta.
  await cdp("Page.navigate", { url: URL_APP });
  await dormir(1500);
  await ev("localStorage.clear(); localStorage.setItem('nai:idioma', JSON.stringify('es')); true");
  await cdp("Page.navigate", { url: URL_APP });
  await dormir(3000);

  // Módulos reales de la app (los sirve Vite)
  await ev(`(async () => {
    window.__m = {
      clave: await import("/src/lib/apiKey.js"),
      ai: await import("/src/lib/ai.js"),
      coach: await import("/src/lib/coach.js"),
    };
    return true;
  })()`);
  if (!fotoB64) {
    fotoB64 = await ev(`(async () => {
      const c = document.createElement("canvas"); c.width = 900; c.height = 700;
      const x = c.getContext("2d");
      x.fillStyle = "#6b4a2f"; x.fillRect(0, 0, 900, 700);
      x.fillStyle = "#f4f1ea"; x.beginPath(); x.arc(450, 350, 300, 0, 7); x.fill();
      x.fillStyle = "#e8835a"; x.beginPath(); x.ellipse(380, 300, 130, 80, 0.3, 0, 7); x.fill();
      x.fillStyle = "#d9c79a"; x.beginPath(); x.ellipse(560, 420, 120, 90, 0, 0, 7); x.fill();
      x.fillStyle = "#3f8f3a"; for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(330 + k * 22, 470 + (k % 3) * 14, 22, 0, 7); x.fill(); }
      return c.toDataURL("image/jpeg", 0.9).split(",")[1];
    })()`);
  }
  const lista = await ev(`__m.clave.MODELOS_GEMINI.filter(m => m.v !== __m.clave.MODELO_PERSONALIZADO).map(m => m.v)`);
  const modelos = SOLO ? [SOLO] : lista;
  log(`Modelos a probar: ${modelos.join(", ")}\nFoto: ${FOTO || "plato dibujado"}\n`);

  await ev(`__m.clave.setApiKeys([{ key: ${JSON.stringify(CLAVE)}, invalida: false, agotadaHasta: null }]).then(() => true)`);

  for (const modelo of VIA === "escritorio" ? [] : modelos) {
    log(`── ${modelo} · web/APK ──`);
    await ev(`__m.clave.setModelo(${JSON.stringify(modelo)}).then(() => true)`);
    await paso(modelo, "web", "Validar clave", async () => {
      const r = await ev(`__m.clave.validarClaveYModelo({ apiKey: ${JSON.stringify(CLAVE)}, modelo: ${JSON.stringify(modelo)} })`);
      if (!r.ok) throw new Error(r.error);
      return "clave y modelo válidos";
    });
    await paso(modelo, "web", "Análisis con foto", async () =>
      resumenComida(await ev(`__m.ai.analizarIA(${JSON.stringify(fotoB64)}, ${JSON.stringify(fotoMime)}, "", null)`)));
    await paso(modelo, "web", "Análisis por texto", async () =>
      resumenComida(await ev(`__m.ai.analizarIA(null, null, ${JSON.stringify(TEXTO)}, null)`)));
    await paso(modelo, "web", "Crear recetas", async () => {
      const l = await ev(`__m.ai.crearComidaIA({ dietType: "none", exclusiones: "", tipoComida: "cena", intensidad: null, entrenamiento: null })`);
      if (!l.length) throw new Error("sin recetas");
      return l.map((r) => `${r.mealName} (${Math.round(r.caloriesKcal)} kcal, ${r.ingredients?.length ?? 0} ingr., ${r.steps?.length ?? 0} pasos)`).join(" | ");
    });
    await paso(modelo, "web", "Despensa", async () => {
      const l = await ev(`__m.ai.analizarDespensaIA(${JSON.stringify(DESPENSA)}, null, null, ${JSON.stringify(PERFIL)})`);
      if (!l.length) throw new Error("sin recetas");
      return l.map((r) => `${r.mealName} (${Math.round(r.caloriesKcal)} kcal)`).join(" | ");
    });
    await paso(modelo, "web", "Mensaje al entrenador", async () => {
      const r = await ev(`(async () => {
        const c = await __m.coach.crearConversacion({ titulo: "Prueba" });
        const res = await __m.coach.enviarMensajeCoach(c.id, "Hoy he cenado fuera una hamburguesa con patatas. ¿Qué hago mañana?", { perfil: ${JSON.stringify(PERFIL)}, objetivos: ${JSON.stringify(OBJETIVOS)}, comidasHoy: [] });
        const conv = await __m.coach.getConversacion(c.id);
        const ultimo = conv.mensajes.at(-1);
        return { texto: ultimo?.texto || "", rol: ultimo?.rol, res: typeof res };
      })()`);
      if (r.rol !== "coach" || !r.texto) throw new Error("sin respuesta del entrenador");
      if (r.texto.trimStart().startsWith("{")) throw new Error("la respuesta llegó como JSON crudo");
      return `${r.texto.length} caracteres: «${r.texto.slice(0, 110).replace(/\s+/g, " ")}…»`;
    });
  }

  // Escritorio: electron/gemini.js con la clave en process.env (solo en memoria)
  process.env.GEMINI_API_KEY = CLAVE;
  const escritorio = await import(pathToFileURL(path.resolve("electron/gemini.js")).href);
  for (const modelo of VIA === "web" ? [] : modelos) {
    log(`── ${modelo} · escritorio ──`);
    process.env.GEMINI_MODEL = modelo;
    await paso(modelo, "escritorio", "Análisis con foto", async () => {
      const p = await escritorio.analizarComida({ b64: fotoB64, mime: fotoMime, nota: "", macrosUsuario: null });
      return `${p.meal_name} · ${Math.round(p.nutrition_estimate?.calories_kcal)} kcal · confianza ${p.confidence}`;
    });
    await paso(modelo, "escritorio", "Análisis por texto", async () => {
      const p = await escritorio.analizarComida({ b64: null, mime: null, nota: TEXTO, macrosUsuario: null });
      return `${p.meal_name} · ${Math.round(p.nutrition_estimate?.calories_kcal)} kcal · confianza ${p.confidence}`;
    });
    await paso(modelo, "escritorio", "Crear recetas", async () => {
      // NB: la pantalla Crear de escritorio no envía macrosObjetivo (fallo previo,
      // pendiente de decidir); aquí se pasan para probar el modelo.
      const p = await escritorio.crearComida({ dietType: "none", exclusiones: [], tipoComida: "cena",
        macrosObjetivo: { caloriesKcal: 700, proteinG: 45, carbohydratesG: 80, fatG: 20 } });
      const l = Array.isArray(p) ? p : p?.suggestions ?? [p];
      return `${l.length} receta(s): ${l.map((r) => r.meal_name).join(" | ")}`;
    });
    await paso(modelo, "escritorio", "Despensa", async () => {
      const p = await escritorio.analizarDespensa({ itemsTexto: DESPENSA, b64: null, mime: null, perfil: PERFIL });
      const l = Array.isArray(p) ? p : p?.suggestions ?? [p];
      return `${l.length} receta(s): ${l.map((r) => r.meal_name).join(" | ")}`;
    });
  }

  const malos = resultados.filter((r) => !r.ok);
  log(`\n${resultados.length - malos.length}/${resultados.length} pruebas bien.`);
  for (const r of malos) log(`  ✗ ${r.modelo} · ${r.via} · ${r.nombre}`);
  if (malos.length) process.exitCode = 1;
} catch (e) {
  log("✗ Error:", e.message);
  process.exitCode = 1;
} finally {
  ws.close();
  chrome.kill();
  await dormir(500);
  try { fs.rmSync(perfilTmp, { recursive: true, force: true }); } catch { /* Chrome puede tener archivos abiertos */ }
}
