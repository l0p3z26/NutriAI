// ═══════════════════════════════════════════════════════
// CAPTURAS DE PANTALLA (herramienta de desarrollo)
// ═══════════════════════════════════════════════════════
// Recorre la app en un Chrome sin interfaz (perfil temporal, sin datos del
// usuario), a 360×800 con densidad 2, y guarda una captura PNG de cada pantalla.
//
// Uso (con `npx vite --port 5174` corriendo):
//   node scripts/capturas.mjs [url] [carpeta]
//   node scripts/capturas.mjs http://localhost:5174/ docs/antes
//
// - Los datos son inventados y se escriben en el localStorage del perfil temporal.
// - La clave de Gemini es falsa: las llamadas a generativelanguage.googleapis.com
//   se interceptan en la página y devuelven respuestas de ejemplo. No sale nada a
//   internet salvo las fuentes de Google (mientras la app las cargue de ahí).
// - Variable CHROME para usar otro navegador basado en Chromium.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const URL_APP = process.argv[2] || "http://localhost:5175/";
const SALIDA = path.resolve(process.argv[3] || "docs/despues");
const PUERTO = 9333;
const ANCHO = 360, ALTO = 800;
const TEMA = process.env.TEMA || "";
const CSS_EXTRA = process.env.CSS_EXTRA || "";   // CSS que se añade a la página (para probar colores)
const SOLO = (process.env.SOLO || "").split(",").filter(Boolean);   // si se indica, solo estas capturas (por nombre)   // "light" | "dark" | "system" (vacío = el de por defecto)

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(SALIDA, { recursive: true });

// ── Datos inventados ─────────────────────────────────────────────────────────
const aHoy = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.toISOString(); };
const aAyer = (h, m) => { const d = new Date(); d.setDate(d.getDate() - 1); d.setHours(h, m, 0, 0); return d.toISOString(); };

const PERFIL = {
  birthDate: "1995-04-12", age: new Date().getFullYear() - 1995 - (new Date() < new Date(new Date().getFullYear(), 3, 12) ? 1 : 0),
  sex: "male", heightCm: 178, weightKg: 76, activityLevel: "moderate",
  exerciseDaysPerWeek: 4, exerciseMinutesPerDay: 60, trainingType: "strength",
  goal: "lose_fat", targetSpeed: "normal",
};
// Mismas fórmulas que calcTargets (src/lib/nutrition.js).
function objetivos(p) {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + 5;
  const kcal = Math.max(1200, Math.round(bmr * 1.55 - 400));
  const prot = Math.round(p.weightKg * 2.1), grasa = Math.round(p.weightKg * 0.7);
  return { caloriesKcal: kcal, proteinG: prot, carbohydratesG: Math.max(0, Math.round((kcal - prot * 4 - grasa * 9) / 4)), fatG: grasa, lowWarn: kcal <= 1200 };
}

const comida = (o) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, userNote: "", summary: "",
  fiberG: null, sugarG: null, sodiumMg: null, detectedFoods: [], ingredients: [], steps: [],
  uncertaintyNotes: [], accuracyTips: [], healthNotes: [], ...o,
});

const COMIDAS_HOY = [
  comida({ createdAt: aHoy(8, 15), mealType: "desayuno", mealName: "Tostadas con aguacate y huevo", caloriesKcal: 420, proteinG: 18, carbohydratesG: 38, fatG: 22, confidence: "high", satiety: "bien", userNote: "Pan integral" }),
  comida({ createdAt: aHoy(14, 5), mealType: "comida", mealName: "Pollo al curry con arroz basmati", caloriesKcal: 690, proteinG: 45, carbohydratesG: 78, fatG: 19, confidence: "medium" }),
  comida({ createdAt: aHoy(17, 40), mealType: "merienda", mealName: "Yogur griego con nueces", caloriesKcal: 260, proteinG: 14, carbohydratesG: 12, fatG: 17, confidence: "high", satiety: "normal" }),
];
const CENA_GRANDE = comida({ createdAt: aHoy(20, 50), mealType: "cena", mealName: "Hamburguesa con patatas fritas", caloriesKcal: 1150, proteinG: 48, carbohydratesG: 96, fatG: 62, confidence: "low" });
const COMIDA_AYER = comida({ createdAt: aAyer(13, 30), mealType: "comida", mealName: "Lentejas estofadas", caloriesKcal: 540, proteinG: 28, carbohydratesG: 70, fatG: 14, confidence: "high" });

const CHATS = [
  { id: "c_1", titulo: "¿Cuánta proteína antes de entrenar?", creado: Date.now() - 86400000, actualizado: Date.now() - 3600000, mensajes: [
    { rol: "user", texto: "¿Cuánta proteína debería tomar antes de entrenar?", ts: Date.now() - 3700000 },
    { rol: "coach", texto: "Con tu peso, entre 20 y 30 g una o dos horas antes es suficiente. Lo que más cuenta es llegar a tus 160 g diarios repartidos en 3-4 tomas.\n\nHoy llevas 77 g: te quedan unos 80 g para cenar y la merienda.", ts: Date.now() - 3600000 },
  ] },
  { id: "c_2", titulo: "Bienvenida", creado: Date.now() - 5 * 86400000, actualizado: Date.now() - 5 * 86400000, mensajes: [
    { rol: "coach", texto: "Hola, soy tu entrenador. Tu objetivo es perder grasa entrenando fuerza 4 días por semana: vamos a priorizar la proteína y un déficit moderado.", ts: Date.now() - 5 * 86400000 },
  ] },
];
const RESUMENES = [
  { id: "r_1", fecha: new Date(Date.now() - 86400000).toLocaleDateString(), ts: Date.now() - 86400000, texto: "Buenas noches. Ayer te quedaste en 1.890 kcal, unas 380 por debajo de tu objetivo, y con 132 g de proteína: te faltaron casi 30 g.\n\nLo hiciste bien con el desayuno. Mañana añade una fuente de proteína a la merienda." },
  { id: "r_2", fecha: new Date(Date.now() - 2 * 86400000).toLocaleDateString(), ts: Date.now() - 2 * 86400000, texto: "Hoy solo registraste dos comidas. Sin datos no puedo ayudarte: apunta también lo que picas entre horas." },
];

function almacenamiento(variante) {
  const hoyStr = new Date().toDateString();
  const comidas = variante === "vacio" ? [COMIDA_AYER]
    : variante === "superado" ? [COMIDA_AYER, ...COMIDAS_HOY, CENA_GRANDE]
    : [COMIDA_AYER, ...COMIDAS_HOY];
  return {
    "nai:perfil": PERFIL,
    "nai:objetivos": objetivos(PERFIL),
    "nai:comidas": comidas,
    "nai:apikeys": [{ key: "AIzaFAKE-solo-capturas-000000000000000", invalida: false, agotadaHasta: null }],
    "nai:modelo": "",
    "nai:modelo_migr": 2,
    "nai:idioma": variante === "fr" ? "fr" : variante === "pt" ? "pt" : "es",
    "nai:chats": CHATS,
    "nai:resumenes": RESUMENES,
    "nai:memoria": { notas: ["Entrena fuerza 4 días por semana", "No le gusta el pescado azul"], social: [], actualizada: Date.now() },
    "nai:coach_unread": true,
    "nai:comidas_fijas": { desayuno: { mealName: "Avena con plátano", caloriesKcal: 380, proteinG: 14, carbohydratesG: 62, fatG: 8, desde: Date.now() - 7 * 86400000 } },
    "nai:frec_added": { fecha: hoyStr, slots: ["desayuno"] },
  };
}

// ── Script que se inyecta en la página antes que la app ───────────────────────
const PRELOAD = `(() => {
  if (${JSON.stringify(CSS_EXTRA)}) document.addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(CSS_EXTRA)}; document.head.appendChild(s); });
  const realFetch = window.fetch.bind(window);
  window.__fake = { delay: 400, meal: "high", fail: null };
  const MEAL = (conf) => ({
    meal_name: conf === "low" ? "Plato de legumbres con embutido" : "Salmón a la plancha con quinoa y verduras",
    summary: conf === "low" ? "Parece un guiso de legumbres con algo de embutido; la salsa no deja ver bien los ingredientes." : "Filete de salmón a la plancha con quinoa, brócoli y zanahoria. Ración normal.",
    detected_foods: conf === "low"
      ? [{ name: "Lentejas", estimated_amount: "250 g", confidence: "medium" }, { name: "Chorizo", estimated_amount: "40 g", confidence: "low" }, { name: "Salsa de tomate", estimated_amount: "2 cucharadas", confidence: "low" }]
      : [{ name: "Salmón", estimated_amount: "150 g", confidence: "high" }, { name: "Quinoa cocida", estimated_amount: "120 g", confidence: "medium" }, { name: "Brócoli", estimated_amount: "80 g", confidence: "high" }, { name: "Aceite de oliva", estimated_amount: "1 cucharada", confidence: "low" }],
    nutrition_estimate: conf === "low"
      ? { calories_kcal: 610, protein_g: 31, carbohydrates_g: 58, fat_g: 26, fiber_g: 14, sugar_g: 6, sodium_mg: 980 }
      : { calories_kcal: 585, protein_g: 42, carbohydrates_g: 41, fat_g: 27, fiber_g: 7, sugar_g: 4, sodium_mg: 320 },
    confidence: conf,
    uncertainty_notes: conf === "low" ? ["No se distingue si el embutido es chorizo o morcilla.", "No sé cuánto aceite lleva el sofrito."] : ["El aceite de la plancha puede sumar 50-100 kcal."],
    accuracy_tips: ["Haz la foto desde arriba y con buena luz.", "Indica si has usado aceite o mantequilla."],
    health_notes: ["Buena fuente de omega 3 y proteína completa."],
  });
  const RECETA = (n, kcal, p, c, g) => ({
    meal_name: n, summary: "Receta sencilla, lista en 20 minutos.",
    nutrition_estimate: { calories_kcal: kcal, protein_g: p, carbohydrates_g: c, fat_g: g, fiber_g: 6, sugar_g: 5, sodium_mg: 400 },
    ingredients: [{ name: "Pechuga de pollo", amount: "150 g" }, { name: "Calabacín", amount: "1 unidad" }, { name: "Arroz integral", amount: "70 g" }, { name: "Aceite de oliva", amount: "1 cucharada" }],
    steps: ["Cuece el arroz 20 minutos.", "Corta el pollo y el calabacín en dados.", "Saltea el pollo 6 minutos y añade el calabacín.", "Sirve con el arroz y un chorrito de aceite."],
    confidence: "high", health_notes: ["Alta en proteína y con fibra."],
  });
  const RECETAS = { suggestions: [RECETA("Salteado de pollo y calabacín", 520, 44, 52, 13), RECETA("Ensalada templada de garbanzos", 480, 22, 55, 18), RECETA("Tortilla de espinacas y feta", 410, 29, 8, 28)] };
  const COACH = { reply: "Una cena fuera no estropea la semana. Mañana prioriza la proteína (unos 40 g por comida) y verdura en la comida y la cena, sin compensar con ayuno.", memory_add: [], social_meal_today: true };
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input && input.url) || String(input);
    if (!url.includes("generativelanguage.googleapis.com")) return realFetch(input, init);
    const f = window.__fake;
    await new Promise((r) => setTimeout(r, f.delay));
    if (f.fail === "network") throw new TypeError("Failed to fetch");
    let body = "";
    try { body = typeof init?.body === "string" ? init.body : (input instanceof Request ? await input.clone().text() : ""); } catch {}
    let out = "ok";
    if (body.includes("social_meal_today")) out = JSON.stringify(COACH);
    else if (body.includes('"steps"')) out = JSON.stringify(RECETAS);
    else if (body.includes("detected_foods")) out = JSON.stringify(MEAL(f.meal));
    return new Response(JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text: out }] }, finishReason: "STOP", index: 0 }], usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 } }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const norm = (s) => (s || "").replace(/\\s+/g, " ").trim();
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth; };
  window.__h = {
    buscar(texto) {
      const els = [...document.querySelectorAll("button, [role=button], a")].filter(visible);
      return els.find((e) => norm(e.getAttribute("aria-label")) === texto || norm(e.textContent) === texto)
        || els.find((e) => norm(e.textContent).includes(texto));
    },
    pulsar(texto) { const e = __h.buscar(texto); if (!e) throw new Error("No encuentro: " + texto); e.click(); return true; },
    escribir(sel, valor, i = 0) {
      const e = [...document.querySelectorAll(sel)].filter(visible)[i];
      if (!e) throw new Error("No encuentro el campo: " + sel + " #" + i);
      const proto = e.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(e, valor);
      e.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    },
    async foto(i = 0) {
      const c = document.createElement("canvas"); c.width = 900; c.height = 700;
      const x = c.getContext("2d");
      x.fillStyle = "#6b4a2f"; x.fillRect(0, 0, 900, 700);
      x.fillStyle = "#f4f1ea"; x.beginPath(); x.arc(450, 350, 300, 0, 7); x.fill();
      x.fillStyle = "#e8835a"; x.beginPath(); x.ellipse(380, 300, 130, 80, 0.3, 0, 7); x.fill();
      x.fillStyle = "#d9c79a"; x.beginPath(); x.ellipse(560, 420, 120, 90, 0, 0, 7); x.fill();
      x.fillStyle = "#3f8f3a"; for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(330 + k * 22, 470 + (k % 3) * 14, 22, 0, 7); x.fill(); }
      const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9));
      const dt = new DataTransfer(); dt.items.add(new File([blob], "plato.jpg", { type: "image/jpeg" }));
      const inp = document.querySelectorAll("input[type=file]")[i];
      inp.files = dt.files; inp.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    },
    tiene(texto) { return document.body.innerText.includes(texto); },
  };
})();`;

// ── Cliente mínimo del protocolo de DevTools ─────────────────────────────────
const perfilTmp = fs.mkdtempSync(path.join(os.tmpdir(), "nai-capturas-"));
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfilTmp}`,
  "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--disable-extensions", "about:blank",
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
const esperas = [];
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pendientes.has(m.id)) {
    const { ok, ko } = pendientes.get(m.id); pendientes.delete(m.id);
    m.error ? ko(new Error(m.error.message)) : ok(m.result);
  } else if (m.method) {
    for (const w of esperas.filter((x) => x.metodo === m.method)) { esperas.splice(esperas.indexOf(w), 1); w.ok(m.params); }
  }
});
const cdp = (method, params = {}) => new Promise((ok, ko) => { const id = ++idSig; pendientes.set(id, { ok, ko }); ws.send(JSON.stringify({ id, method, params })); });
const evento = (metodo) => new Promise((ok) => esperas.push({ metodo, ok }));

async function ev(expr) {
  const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function esperarTexto(texto, ms = 15000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { if (await ev(`__h.tiene(${JSON.stringify(texto)})`)) return; await dormir(150); }
  throw new Error(`No apareció: ${texto}`);
}
const pulsar = async (t, pausa = 700) => { await ev(`__h.pulsar(${JSON.stringify(t)})`); await dormir(pausa); };
const escribir = async (sel, v, i = 0) => { await ev(`__h.escribir(${JSON.stringify(sel)}, ${JSON.stringify(v)}, ${i})`); await dormir(120); };
const fake = (o) => ev(`Object.assign(window.__fake, ${JSON.stringify(o)})`);

async function metricas(alto) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: ANCHO, height: alto, deviceScaleFactor: 2, mobile: true });
}

const hechas = [];
async function captura(nombre, { completa = false } = {}) {
  if (SOLO.length && !SOLO.includes(nombre)) return;
  await ev("document.fonts.ready.then(() => true)");
  await dormir(250);
  let alto = ALTO;
  if (completa) {
    alto = await ev("Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)");
    if (alto > ALTO) { await metricas(alto); await dormir(350); }
  }
  const { data } = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(SALIDA, `${nombre}.png`), Buffer.from(data, "base64"));
  if (alto > ALTO) { await metricas(ALTO); await dormir(200); }
  hechas.push(nombre);
  console.log("✓", nombre);
}

async function cargar() {
  const cargado = evento("Page.loadEventFired");
  await cdp("Page.navigate", { url: URL_APP });
  await cargado;
  const fin = Date.now() + 60000;
  while (Date.now() < fin) {
    const listo = await ev(`!document.getElementById("nutriai-splash") && (document.getElementById("root")?.innerText || "").length > 20 && !document.body.innerText.includes("Cargando NutriAI")`).catch(() => false);
    if (listo) break;
    await dormir(200);
  }
  await dormir(600);
}
async function sembrar(variante) {
  await ev(`localStorage.clear(); const d = ${JSON.stringify(almacenamiento(variante))}; for (const [k, v] of Object.entries(d)) localStorage.setItem(k, JSON.stringify(v)); ${TEMA ? `localStorage.setItem('nai:tema', '${TEMA}');` : ''} true`);
  await cargar();
}

// ── Recorrido (diseño nuevo; mismos nombres que docs/antes para comparar) ─────
const analizarYa = async (p = 900) => { await ev(`document.querySelector(".nai-barra-accion button").click(); true`); await dormir(p); };
const pestana = async (i, p = 1000) => { await ev(`document.querySelectorAll("nav button")[${i}].click(); true`); await dormir(p); };

try {
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await metricas(ALTO);
  await cdp("Page.addScriptToEvaluateOnNewDocument", { source: PRELOAD });

  // 1. Alta desde cero
  await cargar();
  await ev(`localStorage.clear(); ${TEMA ? `localStorage.setItem('nai:tema', '${TEMA}');` : ''} true`);
  await cargar();
  await captura("01-bienvenida");
  await pulsar("Elige tu idioma: Español", 600);
  await captura("02-bienvenida-idiomas");
  await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); true`); await dormir(500);
  await pulsar("Crear mi perfil", 900);
  await captura("03-perfil-paso1");
  await escribir("fieldset input[inputmode=numeric]", "12", 0);
  await escribir("fieldset input[inputmode=numeric]", "04", 1);
  await escribir("fieldset input[inputmode=numeric]", "1995", 2);
  await pulsar("Hombre", 200);
  await escribir("input[inputmode=decimal]", "178", 0);
  await escribir("input[inputmode=decimal]", "76", 1);
  await captura("04-perfil-paso1-relleno");
  await analizarYa(700);
  await captura("05-perfil-paso2", { completa: true });
  await analizarYa(700);
  await captura("06-perfil-paso3", { completa: true });
  await analizarYa(700);
  await captura("07-perfil-paso4", { completa: true });
  await analizarYa(1500);
  await captura("08-conexion", { completa: true });
  await pulsar("Opciones avanzadas", 500);
  await captura("08b-conexion-avanzadas", { completa: true });
  await ev(`document.querySelector('button[aria-haspopup="dialog"]')?.click()`);
  await dormir(600);
  await captura("08c-conexion-modelos");
  await ev(`document.querySelector('[role="radio"][aria-checked="true"]')?.click()`);
  await dormir(500);
  await escribir("input[type=password]", "AIzaFAKE-solo-capturas-000000000000000");
  await fake({ delay: 300 });
  await analizarYa(150);
  await fake({ delay: 5000 });
  await dormir(1200);
  await captura("09-preparando");
  await dormir(5500);
  await captura("10-preparando-listo");
  await fake({ delay: 400 });
  await pulsar("Continuar", 1200);
  await captura("14-hoy-vacio");

  // 2. Hoy
  await sembrar("normal");
  await captura("11-hoy");
  await captura("11-hoy-completa", { completa: true });
  await ev(`[...document.querySelectorAll("main li button")][0].click(); true`); await dormir(600);
  await captura("12-hoy-detalle-comida");
  await sembrar("superado");
  await captura("13-hoy-objetivo-superado", { completa: true });

  // 3. Analizar → Resultado
  await sembrar("normal");
  await pulsar("Analizar", 1200);
  await captura("20-analizar-foto");
  await ev("__h.foto(0)");
  await dormir(900);
  await pulsar("Comida", 300);
  await pulsar("Añadir detalles", 400);
  await escribir("textarea", "Ración grande, con aceite de oliva", 0);
  await captura("21-analizar-foto-rellena", { completa: true });
  await fake({ delay: 6000 });
  await analizarYa(900);
  await captura("22-analizar-cargando");
  await esperarTexto("Guardar en el registro");
  await fake({ delay: 400 });
  await dormir(600);
  await captura("23-resultado");
  await captura("23-resultado-completa", { completa: true });
  await pulsar("Editar alimento: Salmón, 150 g", 600);
  await captura("24-resultado-editando");
  await escribir("input", "180 g", 1);
  await pulsar("Confirmar", 500);
  await captura("24b-resultado-modificado", { completa: true });

  // 4. Analizar por texto → Aclaración, y error
  await pulsar("Nueva comida", 900);
  await pulsar("Escribir", 500);
  await escribir("textarea", "Un plato de lentejas con chorizo y un trozo de pan", 0);
  await captura("25-analizar-texto", { completa: true });
  await fake({ meal: "low" });
  await analizarYa(1500);
  await esperarTexto("Necesitamos tu ayuda");
  await dormir(500);
  await captura("26-aclaracion");
  await fake({ meal: "high", fail: "network" });
  await pulsar("Usar estimación actual", 1200).catch(() => {});
  await pulsar("Volver", 900).catch(() => {});
  await analizarYa(2000);
  await captura("27-analizar-error", { completa: true });
  await fake({ fail: null });

  // 5. Recetas (antes «Crear»)
  await sembrar("normal");
  await pestana(3, 1200);
  await captura("30-crear-preferencias", { completa: true });
  await pulsar("Despensa", 400);
  await escribir("textarea", "Huevos, espinacas, queso feta, tomates y pan integral", 0);
  await captura("31-crear-despensa", { completa: true });
  await sembrar("normal");
  await pestana(3, 1200);
  await analizarYa(1800);
  await captura("32-crear-opciones", { completa: true });
  await ev(`document.querySelector("main ul li > *").click(); true`); await dormir(800);
  await captura("33-crear-detalle", { completa: true });

  // 6. Historial (antes «Registro») y Perfil
  await sembrar("normal");
  await pestana(1, 1200);
  await captura("40-registro", { completa: true });
  await sembrar("normal");
  await pulsar("Perfil y ajustes", 1000);
  await captura("41-perfil", { completa: true });
  await pulsar("Copia de seguridad", 800);
  await captura("41b-copia-seguridad", { completa: true });
  await pulsar("Volver", 600);
  await pulsar("Editar perfil", 1000);
  await captura("42-perfil-editar");

  // 7. Ajustes
  await sembrar("normal");
  await pulsar("Perfil y ajustes", 1000);
  await pulsar("Ajustes", 1200);
  await captura("50-ajustes", { completa: true });
  await pulsar("Idioma", 600);
  await captura("51-ajustes-idioma");
  await pulsar("Volver", 500);
  await pulsar("Historial de Versiones", 600);
  await captura("52-ajustes-historial", { completa: true });
  await pulsar("Volver", 500);
  await pulsar("Inteligencia Artificial", 1200);
  await captura("53-conexion-ajustes", { completa: true });

  // 8. Entrenador, avisos y comidas frecuentes
  await sembrar("normal");
  await pestana(4, 1200);
  await captura("60-entrenador-lista");
  await pulsar("¿Cuánta proteína antes de entrenar?", 800);
  await captura("61-entrenador-conversacion");
  await escribir("textarea", "Hoy he cenado fuera con amigos, ¿cómo lo compenso mañana?", 0);
  await fake({ delay: 5000 });
  await pulsar("Enviar", 900);
  await captura("62-entrenador-pensando");
  await dormir(5000);
  await fake({ delay: 400 });
  await captura("63-entrenador-respuesta");
  await sembrar("normal");
  await pulsar("Avisos del entrenador (hay nuevos)", 1200);
  await captura("64-avisos", { completa: true });
  await sembrar("normal");
  await pulsar("Perfil y ajustes", 1000);
  await pulsar("Comidas frecuentes", 1200);
  await captura("65-comidas-frecuentes", { completa: true });
  await ev(`document.querySelector("[aria-label^='Configurar']").click(); true`); await dormir(700);
  await captura("66-comidas-frecuentes-editor");

  // 9. Idiomas largos y letra grande
  await sembrar("fr");
  await captura("90-hoy-fr", { completa: true });
  await sembrar("pt");
  await captura("91-hoy-pt", { completa: true });
  await cdp("Emulation.setDeviceMetricsOverride", { width: 360, height: 640, deviceScaleFactor: 2, mobile: true });
  await ev(`document.documentElement.style.fontSize = "130%"; true`); await dormir(500);
  await captura("92-hoy-pt-360x640-130");
  await sembrar("normal");
  await ev(`document.documentElement.style.fontSize = "130%"; true`); await dormir(500);
  await captura("93-hoy-360x640-130", { completa: true });

  // 10. Escritorio (raíl y dos columnas)
  await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sembrar("normal");
  await captura("95-escritorio-hoy");
  await pestana(1, 1200);
  await captura("96-escritorio-historial");

  console.log(`\n${hechas.length} capturas en ${SALIDA}`);
} catch (e) {
  console.error("✗ Error:", e.message);
  try { const { data } = await cdp("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(SALIDA, "_error.png"), Buffer.from(data, "base64")); } catch { /* nada */ }
  process.exitCode = 1;
} finally {
  ws.close();
  chrome.kill();
  await dormir(500);
  try { fs.rmSync(perfilTmp, { recursive: true, force: true }); } catch { /* Chrome puede tener archivos abiertos */ }
}
