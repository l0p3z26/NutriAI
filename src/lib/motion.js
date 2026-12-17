// ═══════════════════════════════════════════════════════
// MOVIMIENTO (lado JS)
// ═══════════════════════════════════════════════════════
// Lo que no se puede hacer solo con CSS: números que cuentan, salidas de hojas y
// diálogos (seguir montados mientras se van) y la foto que vuela hasta Hoy.
// Las duraciones salen de los tokens de tokens.css, así que con «reducir
// movimiento» (duración 0) todo es instantáneo también aquí.
import { useEffect, useRef, useState } from "react";

export function reducirMovimiento() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
}

// Duración de un token de tokens.css en milisegundos (0 con reducir movimiento).
export function duracion(token) {
  if (typeof window === "undefined" || reducirMovimiento()) return 0;
  const v = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const n = parseFloat(v);
  if (!Number.isFinite(n)) return 0;
  return v.endsWith("ms") ? n : v.endsWith("s") ? n * 1000 : n;
}

// Curva de las entradas (equivale a --ease-out para los contadores).
const salida = (t) => 1 - Math.pow(1 - t, 4);

// Valor que va de `desde` (al aparecer) o del valor anterior (al cambiar) hasta
// `valor` en --dur-count. Devuelve el número intermedio (sin redondear).
export function useContador(valor, { desde = 0, token = "--dur-count" } = {}) {
  const objetivo = Number(valor) || 0;
  const [mostrado, setMostrado] = useState(() => (duracion(token) ? Number(desde) || 0 : objetivo));
  const actual = useRef(mostrado);
  useEffect(() => {
    const inicio = actual.current;
    const ms = duracion(token);
    if (!ms || inicio === objetivo) { actual.current = objetivo; setMostrado(objetivo); return; }
    let raf;
    const t0 = performance.now();
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - t0) / ms);
      const v = t >= 1 ? objetivo : inicio + (objetivo - inicio) * salida(t);
      actual.current = v;
      setMostrado(v);
      if (t < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [objetivo, token]);
  return mostrado;
}

// Para hojas, diálogos y avisos: sigue montado mientras dura la salida.
// Devuelve { visible, saliendo }.
export function usePresencia(open, token = "--dur-exit") {
  const [montado, setMontado] = useState(open);
  useEffect(() => {
    if (open) { setMontado(true); return; }
    const ms = duracion(token);
    if (!ms) { setMontado(false); return; }
    const id = setTimeout(() => setMontado(false), ms);
    return () => clearTimeout(id);
  }, [open, token]);
  return { visible: open || montado, saliendo: !open && montado };
}

// La foto de una comida recién guardada vuela desde donde estaba (rectángulo
// `desde`, p. ej. la foto del Resultado) hasta su miniatura en Hoy (`destino`).
// Es un clon fijo encima de todo, que solo se mueve con transform; la miniatura
// real aparece al llegar. No bloquea nada: el clon no recibe toques.
export function volarFoto({ src, desde, destino }) {
  const ms = duracion("--dur-fly");
  if (!ms || !src || !desde || !destino?.getBoundingClientRect || typeof destino.animate !== "function") return;
  const fin = destino.getBoundingClientRect();
  if (!fin.width || !fin.height) return;
  // Sale como un cuadrado centrado en la foto de origen (misma proporción que la
  // miniatura): así la escala es uniforme y la imagen no se deforma.
  const lado = Math.min(desde.width, desde.height);
  const x0 = desde.left + (desde.width - lado) / 2;
  const y0 = desde.top + (desde.height - lado) / 2;
  const escala = lado / fin.width;

  const clon = document.createElement("img");
  clon.src = src;
  clon.alt = "";
  clon.setAttribute("aria-hidden", "true");
  clon.className = "nai-foto-vuelo";
  Object.assign(clon.style, {
    left: `${fin.left}px`, top: `${fin.top}px`, width: `${fin.width}px`, height: `${fin.height}px`,
    borderRadius: getComputedStyle(destino).borderRadius,
  });
  document.body.appendChild(clon);

  const curva = getComputedStyle(document.documentElement).getPropertyValue("--ease-out").trim() || "ease-out";
  const anim = clon.animate([
    { transform: `translate(${x0 - fin.left}px, ${y0 - fin.top}px) scale(${escala})`, opacity: 1 },
    { transform: "none", opacity: 1 },
  ], { duration: ms, easing: curva });
  const real = destino.animate([{ opacity: 0 }, { opacity: 0, offset: 0.85 }, { opacity: 1 }], { duration: ms });
  const quitar = () => { clon.remove(); };
  anim.onfinish = quitar;
  anim.oncancel = quitar;
  // Por si la pestaña pasa a segundo plano y la animación no termina.
  setTimeout(quitar, ms + 500);
  return { anim, real };
}
