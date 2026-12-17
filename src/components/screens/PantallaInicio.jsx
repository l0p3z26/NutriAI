// ═══════════════════════════════════════════════════════
// HOY (panel principal)
// ═══════════════════════════════════════════════════════
// Conecta la vista de Hoy con los datos de la app. La vista está en
// screens/hoy/HoyVista.jsx (también la usa el catálogo de desarrollo).
import { useEffect, useState } from "react";
import { getComidasFijas, FRANJAS_FRECUENTES } from "../../lib/comidasFijas.js";
import HoyVista from "./hoy/HoyVista.jsx";

export default function PantallaInicio({
  objetivos, comidas, onAnalizar, onEliminarComida, onReiniciarDia, onNotificaciones, onPerfil, onFrecuentes, coachNoLeido, onFeedback,
  recienGuardada,
}) {
  // Acceso a Comidas frecuentes desde Hoy cuando alguna franja no está configurada.
  const [sinConfigurar, setSinConfigurar] = useState(false);
  useEffect(() => {
    let vivo = true;
    getComidasFijas().then((g) => { if (vivo) setSinConfigurar(FRANJAS_FRECUENTES.some((f) => !g[f.id])); });
    return () => { vivo = false; };
  }, []);

  return (
    <HoyVista
      objetivos={objetivos} comidas={comidas} coachNoLeido={coachNoLeido}
      hayFrecuentesSinConfigurar={sinConfigurar} recienGuardada={recienGuardada}
      onAnalizar={onAnalizar} onAvisos={onNotificaciones} onPerfil={onPerfil} onFrecuentes={onFrecuentes}
      onEliminar={onEliminarComida} onFeedback={onFeedback} onReiniciar={onReiniciarDia}
    />
  );
}
