import { useContador } from "../../lib/motion.js";

// Número que cuenta hasta su valor al aparecer (desde `desde`) y al cambiar.
// Solo texto: quien lo use da la cifra final a los lectores de pantalla
// (aria-label, aria-valuetext…), porque los intermedios no significan nada.
export default function Contador({ valor, desde = 0, formato = String }) {
  const v = useContador(valor, { desde });
  return formato(Math.round(v));
}
