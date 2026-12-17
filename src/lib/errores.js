// ═══════════════════════════════════════════════════════
// ERRORES PARA LA INTERFAZ
// ═══════════════════════════════════════════════════════
// Traduce un error técnico (red, cuota, modelo saturado…) a un título y un
// mensaje que digan qué ha pasado y qué hacer. Solo presentación: no cambia
// cómo se llama a la IA ni cómo se rotan las claves.
import { traducir } from "./i18n.jsx";

export function describirError(e) {
  const msg = (e?.message || (typeof e === "string" ? e : "") || "").trim();
  const sinRed = typeof navigator !== "undefined" && navigator.onLine === false;
  if (sinRed || /failed to fetch|fetch failed|networkerror|network request failed|load failed|err_internet/i.test(msg)) {
    return { tipo: "red", titulo: traducir("error.sin_conexion_t"), mensaje: traducir("err.sin_conexion") };
  }
  if (msg && msg === traducir("err.todas_agotadas")) return { tipo: "cuota", titulo: traducir("error.sin_cuota_t"), mensaje: msg };
  if (msg && msg === traducir("err.falta_clave")) return { tipo: "clave", titulo: traducir("error.falta_clave_t"), mensaje: msg };
  if (msg && msg === traducir("err.tiempo_agotado")) return { tipo: "lento", titulo: traducir("error.lento_t"), mensaje: msg };
  if (/\b503\b|overloaded|unavailable|high demand/i.test(msg)) {
    return { tipo: "saturado", titulo: traducir("error.saturado_t"), mensaje: traducir("err.modelos_saturados") };
  }
  return { tipo: "otro", titulo: null, mensaje: msg || null };
}
