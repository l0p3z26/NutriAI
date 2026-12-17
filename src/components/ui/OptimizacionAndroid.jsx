import { useState, useEffect, useRef } from "react";
import { Rocket, BatteryCharging, CheckCircle2, Circle } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import Button from "./Button.jsx";
import styles from "./OptimizacionAndroid.module.css";
import {
  abrirInicioAutomatico, abrirAjustesBateria,
  bateriaSinRestricciones, getInicioMarcado, setInicioMarcado,
} from "../../lib/notificaciones.js";

// Dos tarjetas (Inicio automático + Batería sin restricciones). Cada una muestra
// su estado (Pendiente de activar / Activado) y un botón que abre la ruta del
// sistema. La BATERÍA se detecta de verdad (isIgnoringBatteryOptimizations); el
// INICIO AUTOMÁTICO no es detectable por ninguna API, así que se marca como
// activado cuando el usuario vuelve de su pantalla de ajustes.
// `onEstado({ inicio, bateria })` informa al padre (para habilitar "Continuar").
export default function OptimizacionAndroid({ onEstado }) {
  const t = useT();
  const [inicio, setInicio] = useState(false);
  const [bateria, setBateria] = useState(false);
  const visitandoInicio = useRef(false);

  const refrescar = async () => {
    if (visitandoInicio.current) { await setInicioMarcado(true); visitandoInicio.current = false; }
    setInicio(await getInicioMarcado());
    setBateria(await bateriaSinRestricciones());
  };

  useEffect(() => {
    refrescar();
    let quitar;
    (async () => {
      if (!(typeof window !== "undefined" && window.Capacitor?.isNativePlatform?.())) return;
      const { App } = await import("@capacitor/app");
      const h = await App.addListener("appStateChange", ({ isActive }) => { if (isActive) refrescar(); });
      quitar = () => h.remove();
    })();
    return () => { if (quitar) quitar(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { onEstado?.({ inicio, bateria }); }, [inicio, bateria, onEstado]);

  const pulsarInicio = async () => { visitandoInicio.current = true; await abrirInicioAutomatico(); };
  const pulsarBateria = async () => { await abrirAjustesBateria(); };

  const items = [
    { icono: <Rocket />, titulo: t("optim.inicio_titulo"), texto: t("optim.inicio_texto"), hecho: inicio, accion: pulsarInicio },
    { icono: <BatteryCharging />, titulo: t("optim.bateria_titulo"), texto: t("optim.bateria_texto"), hecho: bateria, accion: pulsarBateria },
  ];

  return (
    <ul className={`${styles.lista} nai-escalonada`}>
      {items.map((it) => (
        <li key={it.titulo} className={[styles.item, it.hecho && styles.hecho].filter(Boolean).join(" ")}>
          <div className={styles.cab}>
            <span className={styles.icono} aria-hidden="true">{it.icono}</span>
            <span className={styles.titulo}>{it.titulo}</span>
            <span className={styles.estado}>
              {it.hecho ? <CheckCircle2 aria-hidden="true" /> : <Circle aria-hidden="true" />}
              {it.hecho ? t("optim.activado") : t("optim.pendiente")}
            </span>
          </div>
          <p className={styles.texto}>{it.texto}</p>
          <Button variant="secondary" fullWidth onClick={() => it.accion()}>
            {it.hecho ? t("optim.activado") : t("optim.activar")}
          </Button>
        </li>
      ))}
    </ul>
  );
}
