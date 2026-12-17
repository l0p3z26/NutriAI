// ═══════════════════════════════════════════════════════
// MEDIR EL ANÁLISIS DE COMIDAS (herramienta de desarrollo)
// ═══════════════════════════════════════════════════════
// Mide cuánto tarda el análisis de una comida (por texto y por foto) con
// distintas configuraciones y compara las cifras que devuelve cada una, con el
// mismo prompt y el mismo esquema que la app (se leen de src/lib/gemini-client.js).
//
// Uso (con `npx vite --port 5175` corriendo, para preparar las fotos con el
// mismo código de compresión que la app):
//   node scripts/medir-analisis.mjs [--n 2] [--solo id-modelo]
//        [--variantes actual,bajo,foto768] [--fotos carpeta] [--sin-fotos]
//
// - Clave: NAI_CLAVE o GEMINI_API_KEY en .env (nunca se imprime).
// - Fotos: las .jpg de --fotos (o NAI_FOTOS); sin carpeta, un plato dibujado.
//   La precisión real solo se puede juzgar con fotos de comida de verdad.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

const args = process.argv.slice(2);
const opcion = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const N = Number(opcion("--n", 2));
const SOLO = opcion("--solo");
const PAUSA = Number(opcion("--pausa", 4000));
const LIMITE = Number(opcion("--limite", 150000));
const DIR_FOTOS = opcion("--fotos", process.env.NAI_FOTOS || null);
const SIN_FOTOS = args.includes("--sin-fotos");
const URL_APP = args.find((a) => /^https?:/.test(a)) || "http://localhost:5175/";
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

function leerClave() {
  if (process.env.NAI_CLAVE) return process.env.NAI_CLAVE.trim();
  try {
    const l = fs.readFileSync(".env", "utf8").split(/\r?\n/).find((x) => /^\s*GEMINI_API_KEY\s*=/.test(x));
    return l?.split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "") || "";
  } catch { return ""; }
}
const CLAVE = leerClave();
if (!CLAVE) { console.error("Sin clave."); process.exit(1); }
const limpio = (x) => String(x ?? "").split(CLAVE).join("***");
const log = (...a) => console.log(...a.map(limpio));

// ── Esquema y prompt de la app ────────────────────────────────────────────────
const src = fs.readFileSync("src/lib/gemini-client.js", "utf8");
const bloque = (nombre) => {
  const i = src.indexOf(`const ${nombre} = {`);
  let p = src.indexOf("{", i), prof = 0, j = p;
  for (; j < src.length; j++) { if (src[j] === "{") prof++; else if (src[j] === "}" && --prof === 0) break; }
  return src.slice(p, j + 1);
};
const CONFIDENCE_ENUM = ["high", "medium", "low"];
// eslint-disable-next-line no-new-func
const DETECTED_FOOD_SCHEMA = new Function("CONFIDENCE_ENUM", `return ${bloque("DETECTED_FOOD_SCHEMA")}`)(CONFIDENCE_ENUM);
const NUTRITION_SCHEMA = new Function(`return ${bloque("NUTRITION_SCHEMA")}`)();
const MEAL_SCHEMA = new Function("CONFIDENCE_ENUM", "DETECTED_FOOD_SCHEMA", "NUTRITION_SCHEMA", `return ${bloque("MEAL_SCHEMA")}`)(CONFIDENCE_ENUM, DETECTED_FOOD_SCHEMA, NUTRITION_SCHEMA);
const MODELOS = [...fs.readFileSync("src/lib/apiKey.js", "utf8").matchAll(/\{ v: "(gemini-[^"]+)"/g)].map((m) => m[1]);
const REGLAS = "Reglas: sé honesto sobre la incertidumbre. Menciona calorías ocultas (aceite, salsas, rebozados, métodos de cocción). Usa la descripción del usuario para mejorar la estimación. Sin consejos médicos.";
const SISTEMA = "Eres un asistente experto en nutrición. Responde SIEMPRE en español de España.";
const TEXTOS = [
  "Un plato de lentejas con chorizo, un trozo de pan y una manzana",
  "Dos huevos fritos con patatas fritas y un vaso de zumo de naranja",
  "Ensalada de pasta con atún, tomate y maíz, unos 300 g",
];

// ── Fotos (preparadas en el navegador con comprimirImagen, como la app) ──────
async function prepararFotos() {
  if (SIN_FOTOS) return [];
  const archivos = [];
  if (DIR_FOTOS) for (const f of fs.readdirSync(DIR_FOTOS)) if (/\.jpe?g$/i.test(f)) archivos.push(path.join(DIR_FOTOS, f));
  const PUERTO = 9337;
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "nai-medir-"));
  const chrome = spawn(process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    ["--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
  try {
    let wsUrl;
    for (let i = 0; i < 100 && !wsUrl; i++) { try { wsUrl = (await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json()).find((x) => x.type === "page")?.webSocketDebuggerUrl; } catch { /* */ } if (!wsUrl) await dormir(200); }
    const ws = new WebSocket(wsUrl);
    await new Promise((r) => ws.addEventListener("open", r, { once: true }));
    let id = 0; const pend = new Map();
    ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
    const cdp = (method, params = {}) => new Promise((ok) => { const i = ++id; pend.set(i, ok); ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async (expression) => { const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text); return r.result.result.value; };
    await cdp("Page.navigate", { url: URL_APP }); await dormir(2500);
    const fuentes = archivos.length ? archivos.map((f) => ({ nombre: path.basename(f), b64: fs.readFileSync(f).toString("base64") })) : [{ nombre: "plato dibujado", b64: null }];
    const out = [];
    for (const f of fuentes) {
      const r = await ev(`(async () => {
        const img = await import("/src/lib/image.js");
        let blob;
        if (${JSON.stringify(f.b64)}) { const bin = atob(${JSON.stringify(f.b64)}); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); blob = new Blob([u], { type: "image/jpeg" }); }
        else {
          const c = document.createElement("canvas"); c.width = 1600; c.height = 1200; const x = c.getContext("2d");
          x.fillStyle = "#6b4a2f"; x.fillRect(0, 0, 1600, 1200); x.fillStyle = "#f4f1ea"; x.beginPath(); x.arc(800, 600, 520, 0, 7); x.fill();
          x.fillStyle = "#e8835a"; x.beginPath(); x.ellipse(680, 520, 230, 140, 0.3, 0, 7); x.fill();
          x.fillStyle = "#d9c79a"; x.beginPath(); x.ellipse(980, 740, 210, 160, 0, 0, 7); x.fill();
          x.fillStyle = "#3f8f3a"; for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(580 + k * 38, 820 + (k % 3) * 24, 38, 0, 7); x.fill(); }
          blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.92));
        }
        const file = new File([blob], "f.jpg", { type: "image/jpeg" });
        const a = await img.comprimirImagen(file);
        const b = await img.comprimirImagen(file, { lado: 768, calidad: 0.8 });
        return { b1024: a.base64, b768: b?.base64 ?? null };
      })()`);
      out.push({ nombre: f.nombre, ...r });
    }
    ws.close();
    return out;
  } finally { chrome.kill(); await dormir(300); try { fs.rmSync(perfil, { recursive: true, force: true }); } catch { /* */ } }
}

const VARIANTES = {
  actual:  { etiqueta: "como hoy: sin thinkingConfig, max 8192, foto 1024", cfg: { maxOutputTokens: 8192 }, foto: "b1024" },
  bajo:    { etiqueta: "thinkingLevel LOW, max 8192, foto 1024", cfg: { maxOutputTokens: 8192, thinkingConfig: { thinkingLevel: "LOW" } }, foto: "b1024" },
  foto768: { etiqueta: "thinkingLevel LOW, foto 768 / 0,8", cfg: { maxOutputTokens: 8192, thinkingConfig: { thinkingLevel: "LOW" } }, foto: "b768" },
};
const elegidas = opcion("--variantes", "actual,bajo").split(",").filter((v) => VARIANTES[v]);
const ai = new GoogleGenAI({ apiKey: CLAVE });

async function analizar(modelo, variante, entrada) {
  const v = VARIANTES[variante];
  const parts = entrada.texto
    ? [{ text: `El usuario describe esta comida: "${entrada.texto}".\nNo hay imagen. Analiza únicamente a partir de la descripción escrita.\n\n${REGLAS}` }]
    : [{ inlineData: { mimeType: "image/jpeg", data: entrada[v.foto] } }, { text: `Analiza esta imagen de comida.\n\n${REGLAS}` }];
  if (!entrada.texto && !entrada[v.foto]) return { ok: false, s: 0, error: "sin foto para esta variante" };
  const t0 = performance.now();
  const ctl = new AbortController();
  const corte = setTimeout(() => ctl.abort(), LIMITE);
  try {
    const r = await ai.models.generateContent({ model: modelo, contents: [{ role: "user", parts }],
      config: { systemInstruction: SISTEMA, responseMimeType: "application/json", responseSchema: MEAL_SCHEMA, abortSignal: ctl.signal, ...v.cfg } });
    const s = (performance.now() - t0) / 1000;
    const u = r.usageMetadata || {};
    const j = JSON.parse(r.text || "{}");
    const n = j.nutrition_estimate || {};
    return { ok: true, s, pensar: u.thoughtsTokenCount || 0, salida: u.candidatesTokenCount || 0, entrada: u.promptTokenCount || 0,
      kcal: Math.round(n.calories_kcal), p: Math.round(n.protein_g), c: Math.round(n.carbohydrates_g), g: Math.round(n.fat_g), nombre: j.meal_name };
  } catch (e) {
    return { ok: false, s: (performance.now() - t0) / 1000, error: ctl.signal.aborted ? `sin respuesta en ${LIMITE / 1000} s` : String(e?.message || e).replace(/\s+/g, " ").slice(0, 140) };
  } finally { clearTimeout(corte); }
}

const fotos = await prepararFotos();
const entradas = [...TEXTOS.map((t) => ({ nombre: `texto: ${t.slice(0, 32)}…`, texto: t })), ...fotos.map((f) => ({ nombre: `foto: ${f.nombre}`, ...f }))];
const modelos = SOLO ? [SOLO] : MODELOS;
const filas = [];
log(`Análisis · ${N} rep. · modelos: ${modelos.join(", ")} · variantes: ${elegidas.join(", ")} · ${entradas.length} entradas\n`);
for (const modelo of modelos) {
  for (const e of entradas) {
    for (const v of elegidas) {
      if (e.texto && v === "foto768") continue;
      for (let i = 0; i < N; i++) {
        const r = await analizar(modelo, v, e);
        filas.push({ modelo, entrada: e.nombre, variante: v, ...r });
        log(`  ${modelo} · ${e.nombre} · ${v} #${i + 1}: ${r.ok
          ? `${r.s.toFixed(1)} s · razonamiento ${r.pensar} · respuesta ${r.salida} · entrada ${r.entrada} · ${r.kcal} kcal P${r.p} C${r.c} G${r.g} · ${r.nombre}`
          : `ERROR (${r.s.toFixed(1)} s): ${r.error}`}`);
        await dormir(PAUSA);
        if (!r.ok && /INVALID_ARGUMENT|\b400\b/.test(r.error)) break;
      }
    }
  }
}
log("\n| Modelo | Configuración | OK | Media (s) | Mediana (s) | Tokens razonamiento | Tokens entrada |");
log("|---|---|---|---|---|---|---|");
for (const modelo of modelos) for (const v of elegidas) {
  const f = filas.filter((x) => x.modelo === modelo && x.variante === v);
  const b = f.filter((x) => x.ok);
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
  const m = (k) => b.length ? b.reduce((a, x) => a + x[k], 0) / b.length : NaN;
  log(`| ${modelo} | ${VARIANTES[v].etiqueta} | ${b.length}/${f.length} | ${m("s").toFixed(1)} | ${med(b.map((x) => x.s)).toFixed(1)} | ${Math.round(m("pensar"))} | ${Math.round(m("entrada"))} |`);
}
log("\nCifras por entrada (media de las repeticiones correctas):");
for (const e of entradas) for (const modelo of modelos) {
  const linea = elegidas.map((v) => {
    const b = filas.filter((x) => x.modelo === modelo && x.variante === v && x.entrada === e.nombre && x.ok);
    if (!b.length) return `${v}: —`;
    const m = (k) => Math.round(b.reduce((a, x) => a + x[k], 0) / b.length);
    return `${v}: ${m("kcal")} kcal P${m("p")} C${m("c")} G${m("g")}`;
  }).join(" | ");
  log(`  ${e.nombre} · ${modelo} → ${linea}`);
}
