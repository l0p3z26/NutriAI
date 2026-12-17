import { Sun, Moon } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import { alternarTema } from "../../lib/tema.js";
import { useTema } from "../../lib/useTema.js";
import IconButton from "./IconButton.jsx";

// Botón de 48 px para alternar claro ⇄ oscuro desde cualquier encabezado.
export default function BotonTema({ variant = "ghost" }) {
  const t = useT();
  const { efectivo } = useTema();
  return (
    <IconButton variant={variant} icon={efectivo === "dark" ? <Sun /> : <Moon />}
      label={efectivo === "dark" ? t("tema.a_claro") : t("tema.a_oscuro")}
      onClick={(e) => alternarTema({ x: e.clientX || undefined, y: e.clientY || undefined })} />
  );
}
