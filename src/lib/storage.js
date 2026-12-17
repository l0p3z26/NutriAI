// ═══════════════════════════════════════════════════════
// ALMACENAMIENTO
// ═══════════════════════════════════════════════════════
// En el artefacto de Claude.ai esto envolvía window.storage. Aquí envuelve
// el puente IPC expuesto por electron/preload.cjs, que a su vez habla con
// electron-store (JSON en disco, en la carpeta de datos del usuario) desde
// el proceso principal. Las pantallas no necesitan saber nada de esto.
export const KEYS = {
  PERFIL: "nai:perfil",
  OBJETIVOS: "nai:objetivos",
  COMIDAS: "nai:comidas",
  COMIDAS_FIJAS: "nai:comidas_fijas",   // comidas frecuentes por franja (desayuno, etc.)
  FREC_ADDED: "nai:frec_added",         // franjas ya auto-añadidas hoy (para no duplicar)
  // Solo versión web/APK: cada usuario trae su propia clave de Gemini y elige
  // el modelo. En Electron la clave va incrustada, así que estas no se usan.
  APIKEY: "nai:apikey",       // (heredado) clave única antigua; se migra a APIKEYS
  APIKEYS: "nai:apikeys",     // lista de claves con rotación automática
  MODELO: "nai:modelo",       // "" = auto (sigue el recomendado); o un ID fijo
  MODELO_MIGR: "nai:modelo_migr",  // marca de migración a modelo "auto" (una vez)
  // Icono del lanzador elegido (solo Android). Ver lib/appIcon.js.
  ICONO: "nai:icono",
  // Idioma de la interfaz (es/en/fr/it/pt). Ver lib/i18n.jsx.
  IDIOMA: "nai:idioma",
  // Notificaciones/recordatorios (solo Android). Ver lib/notificaciones.js.
  NOTIF: "nai:notif",
  // Estado de optimización del sistema (inicio automático marcado por el usuario).
  OPTIM: "nai:optim",
  // Entrenador personal (chat): historial de mensajes y "ficha" aprendida.
  CHAT: "nai:chat",          // (heredado) hilo único antiguo; se migra a CHATS
  CHATS: "nai:chats",        // lista de conversaciones con el entrenador (Chat)
  RESUMENES: "nai:resumenes", // avisos/resúmenes del entrenador (Notificaciones ✉️)
  MEMORIA: "nai:memoria",    // ficha que la IA va aprendiendo sobre el usuario
  COACH_UNREAD: "nai:coach_unread",  // ¿el entrenador tiene mensajes sin leer? (punto rojo)
  NOTIF_COACH: "nai:notif_coach",    // config del resumen diario del entrenador { activado, h, m }
  RESUMEN_PENDIENTE: "nai:resumen_pendiente",  // hay un resumen diario por generar al abrir el chat
};

// En Electron existe el puente window.nutriai (IPC → electron-store en disco).
// En la versión web/APK (Capacitor) no existe, así que caemos a localStorage,
// que el WebView de Android persiste entre reinicios.
const tieneBridge = () => typeof window !== "undefined" && !!window.nutriai;

export const sg = async (k) => {
  try {
    if (tieneBridge()) return await window.nutriai.storageGet(k);
    const raw = localStorage.getItem(k);
    return raw != null ? JSON.parse(raw) : null;
  } catch { return null; }
};

// Devuelve true si se guardó y false si no (p. ej. almacenamiento lleno). Quien
// no mire el resultado sigue funcionando como antes.
export const ss = async (k, v) => {
  try {
    if (tieneBridge()) { await window.nutriai.storageSet(k, v); return true; }
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch { return false; }
};

export const hoy = () => new Date().toDateString();

// ── Fotos de las comidas ────────────────────────────────────────────────────
// Las comidas analizadas con foto guardan una miniatura (campo opcional `foto`,
// data URL JPEG de unos 8 KB de media con fotos reales; ver lib/image.js). El almacenamiento del WebView
// tiene un límite (unos 5 millones de caracteres), así que solo se conservan
// las MAX_FOTOS miniaturas más recientes: a las comidas más antiguas se les
// quita la foto (la comida sigue entera) y se ven con el icono de siempre.
export const MAX_FOTOS = 120;

const sinFoto = (m) => { const { foto, ...resto } = m; return resto; };

function recortarFotos(lista) {
  const conFoto = lista.filter((m) => m.foto).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (conFoto.length <= MAX_FOTOS) return lista;
  const quitar = new Set(conFoto.slice(MAX_FOTOS).map((m) => m.id));
  return lista.map((m) => (quitar.has(m.id) ? sinFoto(m) : m));
}

// Guarda la lista completa de comidas. Si no cabe (almacenamiento lleno),
// vuelve a intentarlo sin las miniaturas de `idsSinFoto` (o sin ninguna si no
// se indica): la comida se guarda igualmente, sin su foto. Devuelve la lista
// que quedó guardada, o null si ni así cupo (como antes, no se guarda nada).
export async function guardarComidas(lista, idsSinFoto = null) {
  const recortada = recortarFotos(lista);
  if (await ss(KEYS.COMIDAS, recortada)) return recortada;
  const quitar = (m) => m.foto && (!idsSinFoto || idsSinFoto.includes(m.id));
  if (!recortada.some(quitar)) return null;
  const ligera = recortada.map((m) => (quitar(m) ? sinFoto(m) : m));
  if (await ss(KEYS.COMIDAS, ligera)) return ligera;
  if (idsSinFoto) return guardarComidas(lista.map((m) => (m.foto ? sinFoto(m) : m)));
  return null;
}

// Elimina comidas con más de 90 días y persiste el resultado si hubo cambios.
// Devuelve la lista ya depurada de comidas "recientes".
export async function limpiarComidasAntiguas() {
  const todas = (await sg(KEYS.COMIDAS)) ?? [];
  const corte = new Date();
  corte.setDate(corte.getDate() - 90);
  corte.setHours(0, 0, 0, 0);
  const recientes = recortarFotos(todas.filter(m => new Date(m.createdAt) >= corte));
  if (todas.length !== recientes.length || recientes.some((m, i) => m !== todas[i])) {
    await ss(KEYS.COMIDAS, recientes);
  }
  return recientes;
}
