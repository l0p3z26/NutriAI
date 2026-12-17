// ═══════════════════════════════════════════════════════
// COMPROBACIONES DE LA FASE 6 (herramienta de desarrollo)
// ═══════════════════════════════════════════════════════
// Recorridos automáticos en un Chrome sin interfaz (perfil temporal, datos
// inventados, IA simulada como en capturas.mjs):
//   1. Movimiento con «reducir movimiento»: ninguna animación ni transición dura
//      más de 0,01 ms, las cifras salen ya con su valor y todo se puede pulsar.
//   2. Foto de la comida: analizar con foto (grande, 4000×3000), guardar, ver la
//      miniatura en Hoy, en el detalle y en el Historial; recargar y seguir
//      viéndola; medir su peso; borrar y deshacer; reiniciar el día y deshacer.
//   3. Cuota llena: con el almacenamiento casi lleno la comida se guarda igual,
//      sin la foto.
//   4. Copias de seguridad: la miniatura sale en la copia y una copia antigua
//      (sin el campo) se importa bien.
//   5. Entrenador: el alta deja seguir al momento aunque la IA tarde, y el
//      saludo llega después sin duplicarse.
//
// Uso (con `npx vite --port 5175` corriendo):
//   node scripts/comprobar-fase6.mjs [url] [carpeta-capturas]
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const URL_APP = process.argv[2] || "http://localhost:5175/";
const SALIDA = path.resolve(process.argv[3] || "docs/despues");
const PUERTO = 9336;
const MAX_FOTOS_TXT = "120 miniaturas guardadas como máximo";
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(SALIDA, { recursive: true });

// ── Datos (mismos que capturas.mjs, reducidos) ────────────────────────────────
const aHoy = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.toISOString(); };
const PERFIL = { birthDate: "1995-04-12", age: 31, sex: "male", heightCm: 178, weightKg: 76, activityLevel: "moderate", exerciseDaysPerWeek: 4, exerciseMinutesPerDay: 60, trainingType: "strength", goal: "lose_fat", targetSpeed: "normal" };
const OBJ = { caloriesKcal: 2270, proteinG: 160, carbohydratesG: 288, fatG: 53, lowWarn: false };
const comida = (o) => ({ id: `${Math.random().toString(36).slice(2, 9)}`, userNote: "", summary: "", fiberG: null, sugarG: null, sodiumMg: null, detectedFoods: [], uncertaintyNotes: [], accuracyTips: [], healthNotes: [], confidence: "high", ...o });
const COMIDAS = [
  comida({ createdAt: aHoy(8, 15), mealType: "desayuno", mealName: "Tostadas con aguacate", caloriesKcal: 420, proteinG: 18, carbohydratesG: 38, fatG: 22 }),
  comida({ createdAt: aHoy(14, 5), mealType: "comida", mealName: "Pollo al curry con arroz", caloriesKcal: 690, proteinG: 45, carbohydratesG: 78, fatG: 19 }),
];
const BASE = {
  "nai:perfil": PERFIL, "nai:objetivos": OBJ, "nai:comidas": COMIDAS,
  "nai:apikeys": [{ key: "AIzaFAKE-solo-pruebas-0000000000000000", invalida: false, agotadaHasta: null }],
  "nai:modelo": "", "nai:modelo_migr": 3, "nai:idioma": "es",
  "nai:chats": [], "nai:resumenes": [], "nai:memoria": { notas: [], social: [], actualizada: Date.now() },
  "nai:comidas_fijas": {}, "nai:frec_added": { fecha: new Date().toDateString(), slots: [] },
};

// IA simulada: igual que en capturas.mjs (solo lo necesario).
const PRELOAD = `(() => {
  const realFetch = window.fetch.bind(window);
  // porModelo: { modelo: ms } para un modelo lento (Infinity = no contesta);
  // saturado: modelos que dan 503; sinLow: modelos que rechazan thinkingLevel LOW.
  window.__fake = { delay: 400, porModelo: {}, saturado: [], sinLow: [] };
  window.__llamadas = 0;
  window.__registro = [];
  const MEAL = { meal_name: "Salmón a la plancha con quinoa", summary: "Salmón con quinoa y brócoli.",
    detected_foods: [{ name: "Salmón", estimated_amount: "150 g", confidence: "high" }],
    nutrition_estimate: { calories_kcal: 585, protein_g: 42, carbohydrates_g: 41, fat_g: 27, fiber_g: 7, sugar_g: 4, sodium_mg: 320 },
    confidence: "high", uncertainty_notes: [], accuracy_tips: [], health_notes: [] };
  const COACH = { reply: "Hola, soy tu entrenador. Vamos a por tu objetivo.", memory_add: ["Quiere perder grasa"], social_meal_today: false };
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input && input.url) || String(input);
    if (!url.includes("generativelanguage.googleapis.com")) return realFetch(input, init);
    window.__llamadas++;
    const signal = init?.signal;
    const modelo = (url.match(/models\\/([^:]+):/) || [])[1] || "?";
    let body = "";
    try { body = typeof init?.body === "string" ? init.body : ""; } catch {}
    const reg = { modelo, low: body.includes('"thinkingLevel"'), t: performance.now(), fin: null };
    window.__registro.push(reg);
    const err = (code, status, message) => new Response(JSON.stringify({ error: { code, message, status } }), { status: code, headers: { "Content-Type": "application/json" } });
    if (window.__fake.saturado.includes(modelo)) { reg.fin = "503"; return err(503, "UNAVAILABLE", "This model is currently experiencing high demand."); }
    if (reg.low && window.__fake.sinLow.includes(modelo)) { reg.fin = "400"; return err(400, "INVALID_ARGUMENT", "Thinking level LOW is not supported for this model."); }
    const espera = window.__fake.porModelo[modelo] ?? window.__fake.delay;
    try {
      await new Promise((ok, ko) => {
        const id = espera === Infinity ? null : setTimeout(ok, espera);
        signal?.addEventListener("abort", () => { clearTimeout(id); ko(new DOMException("Aborted", "AbortError")); });
      });
    } catch (e) { reg.fin = "cancelada"; throw e; }
    reg.fin = "ok";
    const out = body.includes("social_meal_today") ? JSON.stringify(COACH) : body.includes("detected_foods") ? JSON.stringify(MEAL) : "ok";
    return new Response(JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text: out }] }, finishReason: "STOP", index: 0 }], usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 } }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const norm = (s) => (s || "").replace(/\\s+/g, " ").trim();
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  window.__h = {
    buscar(texto) {
      const els = [...document.querySelectorAll("button, [role=button], a")].filter(visible);
      return els.find((e) => norm(e.getAttribute("aria-label")) === texto || norm(e.textContent) === texto) || els.find((e) => norm(e.textContent).includes(texto));
    },
    pulsar(texto) { const e = __h.buscar(texto); if (!e) throw new Error("No encuentro: " + texto); e.click(); return true; },
    tiene(texto) { return document.body.innerText.includes(texto); },
    // Foto grande "real" (4000×3000, con ruido para que pese como una foto de móvil)
    async fotoGrande() {
      const c = document.createElement("canvas"); c.width = 4000; c.height = 3000;
      const x = c.getContext("2d");
      const g = x.createLinearGradient(0, 0, 4000, 3000); g.addColorStop(0, "#6b4a2f"); g.addColorStop(1, "#2e1d10");
      x.fillStyle = g; x.fillRect(0, 0, 4000, 3000);
      x.fillStyle = "#f4f1ea"; x.beginPath(); x.arc(2000, 1500, 1300, 0, 7); x.fill();
      x.fillStyle = "#e8835a"; x.beginPath(); x.ellipse(1700, 1300, 560, 340, 0.3, 0, 7); x.fill();
      x.fillStyle = "#d9c79a"; x.beginPath(); x.ellipse(2450, 1850, 520, 390, 0, 0, 7); x.fill();
      const img = x.getImageData(0, 0, 4000, 3000); const d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 60; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      x.putImageData(img, 0, 0);
      const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.92));
      window.__fotoBytes = blob.size;
      const dt = new DataTransfer(); dt.items.add(new File([blob], "plato.jpg", { type: "image/jpeg" }));
      const inp = document.querySelectorAll("input[type=file]")[0];
      inp.files = dt.files; inp.dispatchEvent(new Event("change", { bubbles: true }));
      return blob.size;
    },
  };
})();`;

// ── CDP mínimo ────────────────────────────────────────────────────────────────
const perfilTmp = fs.mkdtempSync(path.join(os.tmpdir(), "nai-fase6-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfilTmp}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--disable-extensions", "about:blank"], { stdio: "ignore" });
async function urlDepuracion() {
  for (let i = 0; i < 100; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json(); const p = l.find((x) => x.type === "page"); if (p) return p.webSocketDebuggerUrl; } catch { /* arrancando */ }
    await dormir(200);
  }
  throw new Error("Chrome no arrancó");
}
const ws = new WebSocket(await urlDepuracion());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let idSig = 0;
const pendientes = new Map();
const esperas = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pendientes.has(m.id)) { const { ok, ko } = pendientes.get(m.id); pendientes.delete(m.id); m.error ? ko(new Error(m.error.message)) : ok(m.result); }
  else if (m.method) for (const w of esperas.filter((x) => x.metodo === m.method)) { esperas.splice(esperas.indexOf(w), 1); w.ok(m.params); }
});
const cdp = (method, params = {}) => new Promise((ok, ko) => { const id = ++idSig; pendientes.set(id, { ok, ko }); ws.send(JSON.stringify({ id, method, params })); });
const evento = (metodo) => new Promise((ok) => esperas.push({ metodo, ok }));
async function ev(expr) {
  const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function esperar(cond, ms = 15000, que = cond) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { if (await ev(cond).catch(() => false)) return; await dormir(120); }
  throw new Error(`No se cumplió: ${que}`);
}
const esperarTexto = (t, ms) => esperar(`__h.tiene(${JSON.stringify(t)})`, ms, `aparece «${t}»`);
const pulsar = async (t, p = 600) => { await ev(`__h.pulsar(${JSON.stringify(t)})`); await dormir(p); };
async function cargar() {
  const cargado = evento("Page.loadEventFired");
  await cdp("Page.navigate", { url: URL_APP });
  await cargado;
  await esperar(`!document.getElementById("nutriai-splash") && (document.getElementById("root")?.innerText || "").length > 20 && !document.body.innerText.includes("Cargando NutriAI")`, 60000, "app cargada");
  await dormir(500);
}
async function sembrar(datos) {
  await ev(`localStorage.clear(); const d = ${JSON.stringify(datos)}; for (const [k, v] of Object.entries(d)) localStorage.setItem(k, JSON.stringify(v)); true`);
  await cargar();
}
async function captura(nombre) {
  await dormir(300);
  const { data } = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(SALIDA, `${nombre}.png`), Buffer.from(data, "base64"));
  console.log("  📷", nombre);
}
const resultados = [];
function comprobar(nombre, ok, detalle = "") {
  resultados.push({ nombre, ok });
  console.log(`${ok ? "✓" : "✗"} ${nombre}${detalle ? ` · ${detalle}` : ""}`);
}
const comidasGuardadas = () => ev(`JSON.parse(localStorage.getItem("nai:comidas") || "[]")`);

try {
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 2, mobile: true });
  await cdp("Page.addScriptToEvaluateOnNewDocument", { source: PRELOAD });
  await cargar();

  // ── 1. Reducir movimiento ──────────────────────────────────────────────────
  console.log("\n1. Reducir movimiento");
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await sembrar(BASE);
  const auditar = async (donde) => {
    const r = await ev(`(() => {
      const largas = document.getAnimations().map((a) => ({ n: a.animationName || a.transitionProperty || a.constructor.name, d: a.effect?.getComputedTiming?.().duration || 0, del: a.effect?.getComputedTiming?.().delay || 0, it: a.effect?.getComputedTiming?.().iterations }))
        .filter((a) => a.d > 0.02 || a.del > 0 || a.it === Infinity);
      return largas;
    })()`);
    comprobar(`sin movimiento en ${donde}`, r.length === 0, r.length ? JSON.stringify(r.slice(0, 4)) : "0 animaciones con duración");
  };
  await auditar("Hoy");
  const cifra = await ev(`document.querySelector("[role=img] span")?.textContent`);
  comprobar("la cifra del anillo sale ya con su valor", cifra === "1160", `«${cifra}»`);
  await ev(`document.querySelectorAll("nav button")[1].click(); true`); await dormir(400);
  await auditar("Historial");
  await ev(`document.querySelector("main li button").click(); true`); await dormir(300);
  await auditar("hoja de detalle");
  await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); true`); await dormir(100);
  comprobar("la hoja se cierra al momento", await ev(`!document.querySelector("[role=dialog]")`));
  await ev(`document.querySelectorAll("nav button")[4].click(); true`); await dormir(500);
  await auditar("Entrenador");
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });

  // Con movimiento normal: las animaciones existen y son cortas (nada > 1,5 s salvo bucles de carga)
  await sembrar(BASE);
  const conMov = await ev(`document.getAnimations().map((a) => a.effect?.getComputedTiming?.()).filter(Boolean).map((t) => ({ d: t.duration, del: t.delay, it: t.iterations }))`);
  const largas = conMov.filter((t) => t.it !== Infinity && t.d + t.del > 1500);
  comprobar("con movimiento: hay animaciones al entrar en Hoy y ninguna pasa de 1,5 s", conMov.length > 0 && largas.length === 0, `${conMov.length} animaciones`);
  const pulsable = await ev(`(() => { const b = document.querySelector("nav button"); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return b.contains(e); })()`);
  comprobar("los botones se pueden pulsar mientras se anima la entrada", pulsable);

  // ── 2. Foto de la comida ───────────────────────────────────────────────────
  console.log("\n2. Foto de la comida");
  await sembrar(BASE);
  await ev(`document.querySelectorAll("nav button")[2].click(); true`); await dormir(900);
  const bytes = await ev(`__h.fotoGrande()`);
  await dormir(1500);
  await ev(`document.querySelector(".nai-barra-accion button").click(); true`);
  await esperarTexto("Guardar en el registro", 20000);
  await dormir(800);
  await pulsar("Guardar en el registro", 250);
  await captura("70-foto-volando");
  await dormir(1600);
  await captura("71-hoy-con-foto");
  const guardadas = await comidasGuardadas();
  const nueva = guardadas.find((m) => m.mealName.startsWith("Salmón"));
  const peso = nueva?.foto ? nueva.foto.length : 0;
  const dims = nueva?.foto ? await ev(`new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.src = ${JSON.stringify(nueva.foto)}; })`) : null;
  comprobar("la comida guardada lleva miniatura", !!nueva?.foto?.startsWith("data:image/jpeg"),
    `foto original ${(bytes / 1024).toFixed(0)} KB · miniatura ${dims?.join("×")} · ${(peso / 1024).toFixed(1)} K caracteres (~${(peso * 3 / 4 / 1024).toFixed(1)} KB de JPEG)`);
  comprobar("las comidas sin foto siguen sin ella", guardadas.filter((m) => m !== nueva).every((m) => !m.foto));
  const enHoy = await ev(`[...document.querySelectorAll("main li img")].some((i) => i.src.startsWith("data:image/jpeg"))`);
  comprobar("Hoy muestra la miniatura", enHoy);
  await cargar();
  comprobar("tras recargar sigue la miniatura", await ev(`[...document.querySelectorAll("main li img")].some((i) => i.src.startsWith("data:image/jpeg"))`));
  await captura("72-hoy-con-foto-recargada");
  await ev(`[...document.querySelectorAll("main li button")].find((b) => b.querySelector("img")).click(); true`); await dormir(700);
  comprobar("el detalle muestra la foto", await ev(`!!document.querySelector("[role=dialog] img")`));
  await captura("73-detalle-con-foto");
  // Valoración de saciedad: la foto se conserva al re-guardar la comida
  await pulsar("Bien", 400);
  comprobar("al valorar la saciedad (re-guardar) la foto se conserva", !!(await comidasGuardadas()).find((m) => m.id === nueva.id)?.foto);
  await pulsar("Eliminar comida", 600);
  comprobar("borrada", !(await comidasGuardadas()).some((m) => m.id === nueva.id));
  await pulsar("Deshacer", 600);
  comprobar("deshacer el borrado repone la foto", !!(await comidasGuardadas()).find((m) => m.id === nueva.id)?.foto);
  await ev(`document.querySelectorAll("nav button")[1].click(); true`); await dormir(900);
  comprobar("el Historial muestra la miniatura", await ev(`[...document.querySelectorAll("main li img")].some((i) => i.src.startsWith("data:image/jpeg"))`));
  await captura("74-historial-con-foto");
  await ev(`document.querySelectorAll("nav button")[0].click(); true`); await dormir(900);
  await pulsar("Más opciones", 500); await pulsar("Reiniciar día", 500); await pulsar("Reiniciar", 600);
  comprobar("reiniciar el día quita las comidas de hoy", !(await comidasGuardadas()).some((m) => m.id === nueva.id));
  await pulsar("Deshacer", 600);
  comprobar("deshacer el reinicio repone la comida con su foto", !!(await comidasGuardadas()).find((m) => m.id === nueva.id)?.foto);

  // Peso de la miniatura con fotos reales (fondos de Windows, fotografía de
  // 1–4 Mpx; o la carpeta de NAI_FOTOS), pasando por la misma compresión.
  const dirFotos = process.env.NAI_FOTOS || "C:/Windows/Web/Wallpaper";
  const fotos = [];
  const recorrer = (d) => { try { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const r = path.join(d, f.name); if (f.isDirectory()) recorrer(r); else if (/\.jpe?g$/i.test(f.name) && fs.statSync(r).size > 200000) fotos.push(r); } } catch { /* sin acceso */ } };
  recorrer(dirFotos);
  if (fotos.length) {
    const pesos = [];
    for (const f of fotos) {
      const b64 = fs.readFileSync(f).toString("base64");
      const r = await ev(`(async () => {
        const img = await import("/src/lib/image.js");
        const bin = atob("${b64}"); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); const blob = new Blob([u8], { type: "image/jpeg" });
        const c = await img.comprimirImagen(new File([blob], "f.jpg", { type: "image/jpeg" }));
        const m = await img.crearMiniatura(c.dataUrl);
        return { orig: blob.size, ia: c.base64.length, mini: m.length };
      })()`);
      pesos.push(r);
    }
    const media = pesos.reduce((a, p) => a + p.mini, 0) / pesos.length;
    const max = Math.max(...pesos.map((p) => p.mini));
    comprobar(`miniatura con ${pesos.length} fotos reales: media ${(media / 1024).toFixed(1)} K caracteres (~${(media * 0.75 / 1024).toFixed(1)} KB), máx. ${(max / 1024).toFixed(1)} K`, media < 60 * 1024,
      `${MAX_FOTOS_TXT} → hasta ~${(media * 120 / 1024 / 1024).toFixed(1)} M caracteres en fotos`);
  }

  // ── 3. Cuota llena ─────────────────────────────────────────────────────────
  console.log("\n3. Almacenamiento lleno");
  await sembrar(BASE);
  // Relleno hasta que no quepa casi nada (deja ~20 K caracteres libres)
  const libre = await ev(`(() => {
    let tam = 1 << 20, i = 0;
    while (tam >= 1000) { try { localStorage.setItem("relleno" + (i++), "x".repeat(tam)); } catch { tam = tam >> 1; } }
    try { localStorage.removeItem("relleno" + (i - 1)); } catch {}
    let n = 0; try { for (;;) { localStorage.setItem("prueba", "x".repeat(n + 5000)); n += 5000; } } catch {} localStorage.removeItem("prueba");
    return n;
  })()`);
  await ev(`document.querySelectorAll("nav button")[2].click(); true`); await dormir(900);
  await ev(`__h.fotoGrande()`); await dormir(1500);
  await ev(`document.querySelector(".nai-barra-accion button").click(); true`);
  await esperarTexto("Guardar en el registro", 20000); await dormir(500);
  await pulsar("Guardar en el registro", 1500);
  const llenas = await comidasGuardadas();
  const g = llenas.find((m) => m.mealName.startsWith("Salmón"));
  comprobar("con la cuota llena la comida se guarda igualmente, sin foto", !!g && !g.foto, `quedaban ~${(libre / 1024).toFixed(0)} K caracteres libres`);
  comprobar("y Hoy la muestra", await ev(`__h.tiene("Salmón a la plancha")`));
  await ev(`Object.keys(localStorage).filter((k) => k.startsWith("relleno")).forEach((k) => localStorage.removeItem(k)); true`);

  // ── 4. Copias de seguridad ─────────────────────────────────────────────────
  console.log("\n4. Copias de seguridad");
  await sembrar({ ...BASE, "nai:comidas": [...COMIDAS, comida({ createdAt: aHoy(20, 0), mealName: "Con foto", caloriesKcal: 300, proteinG: 10, carbohydratesG: 30, fatG: 10, foto: "data:image/jpeg;base64,/9j/AAAA" })] });
  const copia = await ev(`import("/src/lib/backup.js").then((b) => b.construirBackup())`);
  comprobar("la copia exporta la miniatura", copia.datos["nai:comidas"].some((m) => m.foto));
  await ev(`localStorage.clear(); true`);
  await ev(`import("/src/lib/backup.js").then((b) => b.restaurarBackup(${JSON.stringify(copia)})).then(() => true)`);
  comprobar("y la importa", (await comidasGuardadas()).some((m) => m.foto));
  const antigua = { app: "NutriAI", version: 2, exportadoEn: new Date().toISOString(), datos: { "nai:perfil": PERFIL, "nai:objetivos": OBJ, "nai:comidas": COMIDAS } };
  await ev(`localStorage.clear(); true`);
  await ev(`import("/src/lib/backup.js").then((b) => b.restaurarBackup(${JSON.stringify(antigua)})).then(() => true)`);
  const restauradas = await comidasGuardadas();
  comprobar("una copia antigua (sin el campo) se importa igual", restauradas.length === COMIDAS.length && restauradas.every((m) => !("foto" in m)));

  // ── 5. Entrenador en segundo plano ─────────────────────────────────────────
  console.log("\n5. Entrenador");
  await ev(`localStorage.clear(); true`);
  await sembrar({ ...BASE, "nai:perfil": undefined, "nai:objetivos": undefined });
  await ev(`window.__fake.delay = 6000; true`);
  // Saltamos al paso de preparación como en el alta: perfil guardado + clave.
  await ev(`localStorage.setItem("nai:perfil", JSON.stringify(${JSON.stringify(PERFIL)})); localStorage.setItem("nai:objetivos", JSON.stringify(${JSON.stringify(OBJ)})); true`);
  const t0 = Date.now();
  await ev(`import("/src/lib/coach.js").then((c) => { window.__prep = c.prepararEntrenadorEnSegundoPlano({ perfil: ${JSON.stringify(PERFIL)}, objetivos: ${JSON.stringify(OBJ)} }); return true; })`);
  comprobar("la preparación no bloquea (vuelve al momento)", Date.now() - t0 < 1000, `${Date.now() - t0} ms`);
  await ev(`import("/src/lib/coach.js").then((c) => c.getConversaciones()).then((l) => l.length)`).then((n) => comprobar("al entrar antes de que llegue la respuesta no hay saludo aún", n === 0));
  await ev(`window.__prep.then(() => true)`);
  const convs = await ev(`import("/src/lib/coach.js").then((c) => c.getConversaciones())`);
  comprobar("el saludo llega después y se guarda una sola vez", convs.length === 1, `${convs.length} conversación(es)`);
  await ev(`import("/src/lib/coach.js").then((c) => c.prepararEntrenadorEnSegundoPlano({ perfil: ${JSON.stringify(PERFIL)}, objetivos: ${JSON.stringify(OBJ)} })).then(() => true)`);
  const convs2 = await ev(`import("/src/lib/coach.js").then((c) => c.getConversaciones())`);
  comprobar("prepararlo dos veces no duplica el saludo", convs2.length === 1);

  // ── 6. Tiempos, relevo de modelo, cancelar ─────────────────────────────────
  console.log("\n6. Tiempos de la IA (relevo, límite, cancelar)");
  await sembrar(BASE);
  const prueba = async (cfg, codigo) => ev(`(async () => {
    const g = await import("/src/lib/gemini-client.js");
    Object.assign(g.TIEMPOS.analisis, { relevo: 1500, limite: 5000 });
    Object.assign(window.__fake, { delay: 300, porModelo: {}, saturado: [], sinLow: [] }, ${JSON.stringify(cfg)});
    window.__registro = [];
    const t0 = performance.now();
    let r = null, e = null, relevo = false;
    const ctl = new AbortController();
    ${codigo}
    try { r = await g.analizarComida({ b64: null, mime: null, nota: "pan con tomate", macrosUsuario: null, signal: ctl.signal, alRelevo: () => { relevo = true; } }); }
    catch (x) { e = { msg: x.message, cancel: g.esCancelacion(x) }; }
    await new Promise((ok) => setTimeout(ok, 50));
    Object.assign(g.TIEMPOS.analisis, { relevo: 20000, limite: 90000 });
    return { ms: Math.round(performance.now() - t0), ok: !!r?.meal_name, e, relevo, reg: window.__registro.map((x) => ({ modelo: x.modelo, low: x.low, fin: x.fin })) };
  })()`);
  let r6 = await prueba({}, "");
  comprobar("análisis normal: una sola llamada, sin relevo", r6.ok && r6.reg.length === 1 && !r6.relevo, `${r6.ms} ms`);
  r6 = await prueba({ porModelo: { "gemini-3.8-flash": 1e9 } }, "");
  comprobar("si el modelo elegido no contesta, el relevo con otro modelo da el resultado", r6.ok && r6.relevo && r6.reg[0].fin === "cancelada" && r6.reg.length === 2,
    `${r6.ms} ms · ${r6.reg.map((x) => `${x.modelo}:${x.fin}`).join(", ")}`);
  r6 = await prueba({ saturado: ["gemini-3.8-flash"] }, "");
  comprobar("503 del modelo elegido: cambia de modelo al momento (como antes)", r6.ok && r6.ms < 1500, `${r6.ms} ms · ${r6.reg.map((x) => `${x.modelo}:${x.fin}`).join(", ")}`);
  r6 = await prueba({ delay: 1e9 }, "");
  comprobar("si ningún modelo contesta, error claro al llegar al límite", !r6.ok && /tardando demasiado/.test(r6.e?.msg || "") && r6.ms < 6000 && r6.reg.every((x) => x.fin === "cancelada"),
    `${r6.ms} ms · ${r6.e?.msg}`);
  r6 = await prueba({ delay: 3000 }, "setTimeout(() => ctl.abort(), 400);");
  comprobar("cancelar corta la petición al momento", !r6.ok && r6.e?.cancel && r6.ms < 800 && r6.reg.every((x) => x.fin === "cancelada"), `${r6.ms} ms`);
  // Entrenador: razonamiento bajo, y sin él si el modelo no lo admite
  const coach = async (cfg) => ev(`(async () => {
    const g = await import("/src/lib/gemini-client.js");
    Object.assign(window.__fake, { delay: 200, porModelo: {}, saturado: [], sinLow: [] }, ${JSON.stringify(cfg)});
    window.__registro = [];
    const r = await g.chatCoach({ systemPrompt: "x", contents: [{ role: "user", parts: [{ text: "hola" }] }] });
    return { reply: r.reply, reg: window.__registro.map((x) => ({ modelo: x.modelo, low: x.low, fin: x.fin })) };
  })()`);
  let c6 = await coach({});
  comprobar("el entrenador pide razonamiento bajo (thinkingLevel LOW)", !!c6.reply && c6.reg.length === 1 && c6.reg[0].low);
  c6 = await coach({ sinLow: ["gemini-3.8-flash"] });
  comprobar("si un modelo no admite LOW, se repite sin él y responde igual", !!c6.reply && c6.reg.length === 2 && !c6.reg[1].low, c6.reg.map((x) => `${x.modelo}:${x.low ? "LOW" : "-"}:${x.fin}`).join(", "));
  c6 = await coach({ sinLow: ["gemini-3.8-flash"] });
  comprobar("…y lo recuerda: la siguiente vez va directo sin LOW", !!c6.reply && c6.reg.length === 1 && !c6.reg[0].low);
  // Interfaz: pasos reales y Cancelar en el análisis
  await ev(`Object.assign(window.__fake, { delay: 4000, porModelo: {}, saturado: [], sinLow: [] }); true`);
  await ev(`document.querySelectorAll("nav button")[2].click(); true`); await dormir(900);
  await ev(`__h.fotoGrande()`); await dormir(1500);
  await ev(`document.querySelector(".nai-barra-accion button").click(); true`); await dormir(1200);
  const pasos = await ev(`[...document.querySelectorAll("[role=dialog] ol li")].map((l) => l.textContent)`);
  comprobar("el análisis muestra los pasos reales", pasos.length === 3, pasos.join(" · "));
  await captura("75-analizando-pasos");
  await dormir(2200);
  const seg = await ev(`document.querySelector("[role=dialog] [aria-current=step]")?.textContent || ""`);
  comprobar("cuenta los segundos que lleva", /[2-4] s$/.test(seg), seg);
  await pulsar("Cancelar análisis", 600);
  const tras = await ev(`({ overlay: !!document.querySelector("[role=dialog] ol"), foto: !!document.querySelector("main img"), error: __h.tiene("No se pudo") || __h.tiene("Error") })`);
  comprobar("Cancelar vuelve al formulario con la foto y sin error", !tras.overlay && tras.foto && !tras.error);
  await captura("76-analisis-cancelado");
  await ev(`window.__fake.delay = 400; true`);

  // ── 7. Pantalla de análisis a 360×640 y letra al 130 %, en los 5 idiomas ──
  console.log("\n7. Análisis a 360×640 y 130 % (5 idiomas)");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 360, height: 640, deviceScaleFactor: 2, mobile: true });
  for (const idioma of ["es", "en", "fr", "it", "pt"]) {
    await sembrar({ ...BASE, "nai:idioma": idioma });
    await ev(`document.documentElement.style.fontSize = "130%"; window.__fake.delay = 1e9; true`);
    await ev(`document.querySelectorAll("nav button")[2].click(); true`); await dormir(900);
    await ev(`__h.fotoGrande()`); await dormir(1500);
    await ev(`document.querySelector(".nai-barra-accion button").click(); true`); await dormir(1200);
    const m = await ev(`(() => {
      const d = document.querySelector("[role=dialog]");
      const bs = [...d.querySelectorAll("button")];
      const r = bs.at(-1).getBoundingClientRect();
      return { abajo: Math.round(r.bottom), alto: Math.round(r.height), desborda: d.scrollWidth > d.clientWidth || [...d.querySelectorAll("li, p")].some((e) => e.scrollWidth > e.clientWidth + 1) };
    })()`);
    comprobar(`${idioma}: pasos y Cancelar caben sin desbordar`, m.abajo <= 640 && m.alto >= 48 && !m.desborda, `botón ${m.alto} px de alto, termina en ${m.abajo} px`);
    if (idioma === "fr") await captura("77-analizando-fr-360x640-130");
    await ev(`[...document.querySelectorAll("[role=dialog] button")].at(-1).click(); window.__fake.delay = 400; document.documentElement.style.fontSize = ""; true`); await dormir(500);
  }
  await cdp("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 2, mobile: true });

  const malos = resultados.filter((r) => !r.ok);
  console.log(`\n${resultados.length - malos.length}/${resultados.length} comprobaciones bien.`);
  if (malos.length) process.exitCode = 1;
} catch (e) {
  console.error("✗ Error:", e.message);
  try { const { data } = await cdp("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(SALIDA, "_error-fase6.png"), Buffer.from(data, "base64")); } catch { /* nada */ }
  process.exitCode = 1;
} finally {
  ws.close();
  chrome.kill();
  await dormir(500);
  try { fs.rmSync(perfilTmp, { recursive: true, force: true }); } catch { /* Chrome puede tener archivos abiertos */ }
}
