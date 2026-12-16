// ═══════════════════════════════════════════════════════
// PREPARANDO al entrenador (último paso del alta)
// ═══════════════════════════════════════════════════════
// Onboarding honesto: tras crear el perfil, el entrenador se "prepara" con esos
// datos (construye su ficha inicial y deja un saludo). NO es un entrenamiento de
// modelo (eso no existe con Gemini): es configurar tu asesor con tu perfil.
// Si falla (sin clave/cuota/red), igualmente se puede continuar: la ficha se irá
// construyendo con el uso.
import { useState, useEffect } from "react";
import { Dumbbell, Check, AlertTriangle } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import { prepararEntrenador } from "../../lib/coach.js";
import Button from "../ui/Button.jsx";
import styles from "./PantallaPreparando.module.css";

export default function PantallaPreparando({ perfil, objetivos, onContinuar }) {
  const t = useT();
  const [estado, setEstado] = useState("cargando"); // "cargando" | "listo" | "error"

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        await prepararEntrenador({ perfil, objetivos });
        if (vivo) setEstado("listo");
      } catch {
        if (vivo) setEstado("error");
      }
    })();
    return () => { vivo = false; };
  }, []);

  const terminado = estado !== "cargando";
  const Icono = estado === "listo" ? Check : estado === "error" ? AlertTriangle : Dumbbell;

  return (
    <div className={styles.pagina}>
      <div className={styles.centro} aria-live="polite" aria-busy={!terminado}>
        <div className={[styles.icono, styles[estado]].join(" ")}>
          {!terminado && <span className={styles.anillo} aria-hidden="true" />}
          <Icono aria-hidden="true" />
        </div>
        <h1 className={styles.titulo}>{estado === "cargando" ? t("preparando.titulo") : t("preparando.listo_titulo")}</h1>
        <p className={styles.sub}>
          {estado === "cargando" ? t("preparando.sub") : estado === "listo" ? t("preparando.listo_sub") : t("preparando.error_sub")}
        </p>
      </div>
      <Button size="lg" fullWidth onClick={onContinuar} disabled={!terminado} loading={!terminado}>
        {terminado ? t("preparando.continuar") : t("preparando.espera")}
      </Button>
    </div>
  );
}
