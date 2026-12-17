// ═══════════════════════════════════════════════════════
// MEDIR EL ENTRENADOR (herramienta de desarrollo)
// ═══════════════════════════════════════════════════════
// Mide cuánto tarda la llamada del entrenador a Gemini (preparación del alta,
// resumen diario y un mensaje del chat) con distintas configuraciones, usando
// el mismo prompt de sistema que la app (se lee de src/lib/coach.js) y el mismo
// esquema de respuesta. Sirve para ver dónde se va el tiempo: razonamiento
// ("thinking"), longitud de la salida, modelo…
//
// Uso:
//   node scripts/medir-entrenador.mjs [--n 3] [--tarea preparar|resumen|mensaje]
//        [--solo id-modelo] [--variantes actual,bajo,minimo,budget0]
//
// - La clave se lee de NAI_CLAVE o de GEMINI_API_KEY en .env. Nunca se imprime:
//   cualquier aparición en la salida se sustituye por ***.
// - Los datos del perfil son inventados.
// - Entre llamadas hay una pausa para no chocar con el límite por minuto.
import fs from "node:fs";
import { GoogleGenAI } from "@google/genai";

const args = process.argv.slice(2);
const opcion = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const N = Number(opcion("--n", 3));
const TAREA = opcion("--tarea", "preparar");
const SOLO = opcion("--solo");
const PAUSA = Number(opcion("--pausa", 4000));
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Clave ─────────────────────────────────────────────────────────────────────
function leerClave() {
  if (process.env.NAI_CLAVE) return process.env.NAI_CLAVE.trim();
  try {
    const linea = fs.readFileSync(".env", "utf8").split(/\r?\n/).find((l) => /^\s*GEMINI_API_KEY\s*=/.test(l));
    return linea?.split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "") || "";
  } catch { return ""; }
}
const CLAVE = leerClave();
if (!CLAVE) { console.error("Sin clave: define NAI_CLAVE o GEMINI_API_KEY en .env."); process.exit(1); }
const limpio = (x) => String(x ?? "").split(CLAVE).join("***");
const log = (...a) => console.log(...a.map(limpio));

// ── Lo que usa la app (leído del código, para medir lo que hay ahora) ─────────
const coachSrc = fs.readFileSync("src/lib/coach.js", "utf8");
const clientSrc = fs.readFileSync("src/lib/gemini-client.js", "utf8");
const apiKeySrc = fs.readFileSync("src/lib/apiKey.js", "utf8");
const SYSTEM_COACH = /const SYSTEM_COACH = `([\s\S]*?)`;/.exec(coachSrc)?.[1];
const instruccionDe = (fn) => new RegExp(`function ${fn}[\\s\\S]*?const instruccion = \`([\\s\\S]*?)\`;`).exec(coachSrc)?.[1];
const INSTRUCCION = {
  preparar: instruccionDe("prepararEntrenador"),
  resumen: instruccionDe("generarResumenDiario"),
  mensaje: "Hoy he cenado fuera una hamburguesa con patatas. ¿Qué hago mañana?",
}[TAREA];
if (!SYSTEM_COACH || !INSTRUCCION) { console.error("No he podido leer el prompt de src/lib/coach.js"); process.exit(1); }
const MODELOS = [...apiKeySrc.matchAll(/\{ v: "(gemini-[^"]+)"/g)].map((m) => m[1]);
// maxOutputTokens que usa hoy la app para esta tarea (para la variante "actual").
const maxActual = (() => {
  const fn = TAREA === "preparar" ? "prepararEntrenador" : TAREA === "resumen" ? "generarResumenDiario" : null;
  const bloque = fn ? new RegExp(`function ${fn}[\\s\\S]*?\\n}`).exec(coachSrc)?.[0] : "";
  const m = /maxOutputTokens:\s*(\d+)/.exec(bloque || "") || /export async function chatCoach\([^)]*maxOutputTokens = (\d+)/.exec(clientSrc);
  return m ? Number(m[1]) : 8192;
})();

const COACH_SCHEMA = {
  type: "OBJECT",
  properties: {
    reply: { type: "STRING" },
    memory_add: { type: "ARRAY", items: { type: "STRING" } },
    social_meal_today: { type: "BOOLEAN" },
  },
  required: ["reply", "memory_add", "social_meal_today"],
};

const CONTEXTO = `CONTEXTO DEL USUARIO (privado, no lo recites literalmente):
Perfil: edad 31, hombre, 178 cm, 76 kg, actividad moderada. Objetivo: perder grasa. Entrena: fuerza.
Objetivos diarios: 2270 kcal, 160g proteína, 288g carbohidratos, 53g grasa.
Hoy lleva consumido: 0 kcal, 0g proteína, 0g carbohidratos, 0g grasa (de 0 comidas registradas).
Aún no sabes casi nada del usuario; aprovecha para conocerlo.
Comidas sociales/familiares en los últimos 7 días: 0. Aún es puntual.
`;
const IDIOMA = "Responde SIEMPRE en español de España, sea cual sea el idioma de los datos.";

const VARIANTES = {
  actual:  { etiqueta: `sin thinkingConfig, max ${maxActual}`, cfg: { maxOutputTokens: maxActual } },
  bajo:    { etiqueta: "thinkingLevel LOW, max 2048", cfg: { maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: "LOW" } } },
  minimo:  { etiqueta: "thinkingLevel MINIMAL, max 2048", cfg: { maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: "MINIMAL" } } },
  budget0: { etiqueta: "thinkingBudget 0, max 2048", cfg: { maxOutputTokens: 2048, thinkingConfig: { thinkingBudget: 0 } } },
};
const LIMITE_ANTES = Number(opcion("--limite", 300000));
const elegidas = (opcion("--variantes", Object.keys(VARIANTES).join(","))).split(",").filter((v) => VARIANTES[v]);

const ai = new GoogleGenAI({ apiKey: CLAVE });
const resultados = [];

async function medir(modelo, variante) {
  const config = {
    systemInstruction: `${SYSTEM_COACH}\n\n${CONTEXTO} ${IDIOMA}`,
    responseMimeType: "application/json",
    responseSchema: COACH_SCHEMA,
    ...VARIANTES[variante].cfg,
  };
  const t0 = performance.now();
  try {
    const r = await ai.models.generateContent({ model: modelo, contents: [{ role: "user", parts: [{ text: INSTRUCCION }] }], config });
    const s = (performance.now() - t0) / 1000;
    const u = r.usageMetadata || {};
    let reply = "";
    try { reply = JSON.parse(r.text || "{}").reply || ""; } catch { reply = "(JSON roto)"; }
    return { ok: true, s, pensar: u.thoughtsTokenCount || 0, salida: u.candidatesTokenCount || 0, entrada: u.promptTokenCount || 0,
      fin: r.candidates?.[0]?.finishReason || "?", version: r.modelVersion || "", largo: reply.length };
  } catch (e) {
    const s = (performance.now() - t0) / 1000;
    return { ok: false, s, error: String(e?.message || e).replace(/\s+/g, " ").slice(0, 160) };
  }
}

// ── Modo --app: lo que espera el usuario de punta a punta ────────────────────
// "antes": como la app antes de la fase 6 (modelo elegido; si da 503, el
// siguiente; sin límite de tiempo). "después": como ahora (razonamiento bajo,
// relevo con el siguiente modelo si no contesta en 15 s, límite de 75 s).
// El modelo elegido es el primero del catálogo (o --solo).
if (args.includes("--app")) {
  const orden = SOLO ? [SOLO, ...MODELOS.filter((m) => m !== SOLO)] : MODELOS;
  const llamar = (modelo, cfg, signal) => ai.models.generateContent({ model: modelo, contents: [{ role: "user", parts: [{ text: INSTRUCCION }] }],
    config: { systemInstruction: `${SYSTEM_COACH}\n\n${CONTEXTO} ${IDIOMA}`, responseMimeType: "application/json", responseSchema: COACH_SCHEMA, abortSignal: signal, ...cfg } });
  const es503 = (e) => /503|unavailable|overloaded|high demand/i.test(String(e?.message || e));
  async function antes() {
    let ultimo;
    for (const m of orden) {
      const ctl = new AbortController(); const corte = setTimeout(() => ctl.abort(), LIMITE_ANTES);
      try { await llamar(m, { maxOutputTokens: maxActual }, ctl.signal); return m; }
      catch (e) { ultimo = ctl.signal.aborted ? new Error(`sin respuesta en ${LIMITE_ANTES / 1000} s`) : e; if (!es503(e)) throw ultimo; }
      finally { clearTimeout(corte); }
    }
    throw ultimo;
  }
  function despues() {
    return new Promise((resolve, reject) => {
      let sig = 0, activos = 0, fin = false, tRel = null;
      const ctls = [];
      const acabar = (f, v) => { if (fin) return; fin = true; clearTimeout(tRel); clearTimeout(tLim); ctls.forEach((c) => c.abort()); f(v); };
      const lanzar = () => {
        if (fin || sig >= orden.length) return false;
        const m = orden[sig++]; const c = new AbortController(); ctls.push(c); activos++;
        clearTimeout(tRel);
        if (sig < orden.length) tRel = setTimeout(lanzar, 15000);
        llamar(m, { maxOutputTokens: maxActual, thinkingConfig: { thinkingLevel: "LOW" } }, c.signal).then(() => acabar(resolve, m), (e) => {
          activos--; if (fin) return;
          if (es503(e) && lanzar()) return;
          if (activos > 0) return;
          acabar(reject, e);
        });
        return true;
      };
      const tLim = setTimeout(() => acabar(reject, new Error("límite de 75 s")), 75000);
      lanzar();
    });
  }
  const filas = [];
  for (let i = 0; i < N; i++) {
    for (const [nombre, fn] of [["antes", antes], ["después", despues]]) {
      const t0 = performance.now();
      try { const m = await fn(); filas.push({ nombre, ok: true, s: (performance.now() - t0) / 1000, m }); }
      catch (e) { filas.push({ nombre, ok: false, s: (performance.now() - t0) / 1000, error: String(e?.message || e).replace(/\s+/g, " ").slice(0, 120) }); }
      const f = filas[filas.length - 1];
      log(`  #${i + 1} ${nombre}: ${f.ok ? `${f.s.toFixed(1)} s (respondió ${f.m})` : `ERROR (${f.s.toFixed(1)} s): ${f.error}`}`);
      await dormir(PAUSA);
    }
  }
  log("\n| Flujo | OK | Media (s) | Mediana (s) | Peor (s) |\n|---|---|---|---|---|");
  for (const nombre of ["antes", "después"]) {
    const f = filas.filter((x) => x.nombre === nombre); const b = f.filter((x) => x.ok).map((x) => x.s).sort((a, c) => a - c);
    log(`| ${nombre} | ${b.length}/${f.length} | ${b.length ? (b.reduce((a, x) => a + x, 0) / b.length).toFixed(1) : "—"} | ${b.length ? b[Math.floor(b.length / 2)].toFixed(1) : "—"} | ${Math.max(...f.map((x) => x.s)).toFixed(1)} |`);
  }
  process.exit(0);
}

const modelos = SOLO ? [SOLO] : MODELOS;
log(`Tarea: ${TAREA} · ${N} repeticiones · modelos: ${modelos.join(", ")} · variantes: ${elegidas.join(", ")}\n`);
for (const modelo of modelos) {
  for (const v of elegidas) {
    const filas = [];
    for (let i = 0; i < N; i++) {
      const r = await medir(modelo, v);
      filas.push(r);
      log(`  ${modelo} · ${v} #${i + 1}: ${r.ok
        ? `${r.s.toFixed(1)} s · razonamiento ${r.pensar} · respuesta ${r.salida} · entrada ${r.entrada} · fin ${r.fin} · ${r.largo} car.`
        : `ERROR (${r.s.toFixed(1)} s): ${r.error}`}`);
      await dormir(PAUSA);
      if (!r.ok && /INVALID_ARGUMENT|400/.test(r.error)) break;   // la variante no se admite: no insistir
    }
    const buenos = filas.filter((f) => f.ok);
    const media = (k) => buenos.length ? buenos.reduce((a, f) => a + f[k], 0) / buenos.length : NaN;
    resultados.push({ modelo, variante: v, etiqueta: VARIANTES[v].etiqueta, n: buenos.length, de: filas.length,
      s: media("s"), min: buenos.length ? Math.min(...buenos.map((f) => f.s)) : NaN, max: buenos.length ? Math.max(...buenos.map((f) => f.s)) : NaN,
      pensar: media("pensar"), salida: media("salida"), error: filas.find((f) => !f.ok)?.error });
  }
}

log("\n| Modelo | Configuración | OK | Media (s) | Mín–máx (s) | Tokens razonamiento | Tokens respuesta |");
log("|---|---|---|---|---|---|---|");
for (const r of resultados) {
  log(`| ${r.modelo} | ${r.etiqueta} | ${r.n}/${r.de} | ${Number.isNaN(r.s) ? "—" : r.s.toFixed(1)} | ${Number.isNaN(r.min) ? "—" : `${r.min.toFixed(1)}–${r.max.toFixed(1)}`} | ${Number.isNaN(r.pensar) ? "—" : Math.round(r.pensar)} | ${Number.isNaN(r.salida) ? "—" : Math.round(r.salida)} |${r.error && !r.n ? ` ${r.error}` : ""}`);
}
