import { useRef } from "react";
import { Monitor, Sun, Moon } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import { cambiarTema } from "../../lib/tema.js";
import { useTema } from "../../lib/useTema.js";
import SegmentedControl from "./SegmentedControl.jsx";

// Selector Sistema / Claro / Oscuro. Se aplica al instante, sin confirmar:
// quien lo toca ve el resultado y, si no le gusta, vuelve a tocar.
export default function SelectorTema({ className = "", iconos = true }) {
  const t = useT();
  const { eleccion } = useTema();
  const punto = useRef(null);
  return (
    <div onPointerDownCapture={(e) => { punto.current = { x: e.clientX, y: e.clientY }; }}>
      <SegmentedControl className={className} label={t("tema.etiqueta")} value={eleccion}
        onChange={(v) => cambiarTema(v, punto.current || undefined)}
        options={[
          { value: "system", label: t("tema.sistema"), icon: iconos ? <Monitor /> : undefined },
          { value: "light", label: t("tema.claro"), icon: iconos ? <Sun /> : undefined },
          { value: "dark", label: t("tema.oscuro"), icon: iconos ? <Moon /> : undefined },
        ]} />
    </div>
  );
}
