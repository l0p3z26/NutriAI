// ═══════════════════════════════════════════════════════
// COMPRESIÓN DE IMAGEN EN EL CLIENTE
// ═══════════════════════════════════════════════════════
// Reescala la imagen a un máximo de 1024px en su lado mayor y la reencoda
// como JPEG antes de mandarla a Gemini. Reduce tokens, coste y latencia sin
// pérdida perceptible de calidad de análisis. Devuelve el dataURL (para la
// vista previa) y el base64 + mime (para la llamada a la IA).
import { traducir } from "./i18n.jsx";
const MAX_LADO = 1024;
const CALIDAD_JPEG = 0.85;

// `opciones` ({ lado, calidad }) solo la usan las herramientas de medida; la app
// llama siempre sin ellas (1024 px y 0,85).
export function comprimirImagen(file, { lado = MAX_LADO, calidad = CALIDAD_JPEG } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(traducir("imagen.err_leer")));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(traducir("imagen.err_procesar")));
      img.onload = () => {
        let { width, height } = img;

        if (width > lado || height > lado) {
          if (width >= height) {
            height = Math.round(height * (lado / width));
            width = lado;
          } else {
            width = Math.round(width * (lado / height));
            height = lado;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL("image/jpeg", calidad);
        resolve({ dataUrl, base64: dataUrl.split(",")[1], mime: "image/jpeg" });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// ── Miniatura para guardar con la comida ─────────────────────────────────────
// Al guardar una comida analizada con foto se guarda, dentro de la propia
// comida (campo opcional `foto`), una miniatura JPEG pequeña como data URL:
// lado mayor 360 px y calidad 0,7 (de media unos 8 KB, máx. ~15 KB medido con fotos reales). Se hace a partir de la
// imagen de 1024 px que ya se envió a la IA (no cambia nada de ese envío).
export const LADO_MINIATURA = 360;
export const CALIDAD_MINIATURA = 0.7;

export function crearMiniatura(src, { lado = LADO_MINIATURA, calidad = CALIDAD_MINIATURA } = {}) {
  return new Promise((resolve) => {
    if (!src || typeof document === "undefined") return resolve(null);
    const img = new Image();
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const k = Math.min(1, lado / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * k));
        canvas.height = Math.max(1, Math.round(img.height * k));
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", calidad));
      } catch { resolve(null); }
    };
    img.src = src;
  });
}
