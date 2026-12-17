import { useEffect, useState } from "react";
import { leerTema, temaEfectivo } from "./tema.js";

// Estado del tema para los componentes: { eleccion: "system"|"light"|"dark", efectivo: "light"|"dark" }
export function useTema() {
  const [estado, setEstado] = useState(() => ({ eleccion: leerTema(), efectivo: temaEfectivo() }));
  useEffect(() => {
    const alCambiar = (e) => setEstado({ eleccion: e.detail.eleccion, efectivo: e.detail.efectivo });
    window.addEventListener("nai-tema", alCambiar);
    return () => window.removeEventListener("nai-tema", alCambiar);
  }, []);
  return estado;
}
