// ═══════════════════════════════════════════════════════
// PREPARANDO al entrenador (último paso del alta)
// ═══════════════════════════════════════════════════════
// Onboarding honesto: tras crear el perfil, el entrenador se "prepara" con esos
// datos (construye su ficha inicial y deja un saludo). NO es un entrenamiento de
// modelo (eso no existe con Gemini): es configurar tu asesor con tu perfil.
//
// Fase 6: ya no hay que esperar. La preparación arranca al llegar aquí y sigue en
// segundo plano (lib/coach.js, prepararEntrenadorEnSegundoPlano); Continuar se
// puede pulsar desde el principio. Si la IA contesta mientras se está aquí, se
// ve el «¡Listo!»; si no, el saludo aparece después en el Entrenador. Si falla
// (sin clave/cuota/red), igualmente se continúa: la ficha se irá construyendo
// con el uso.
import { useState, useEffect } from "react";
import { Dumbbell, Check, AlertTriangle } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import { prepararEntrenadorEnSegundoPlano } from "../../lib/coach.js";
import Button from "../ui/Button.jsx";
import styles from "./PantallaPreparando.module.css";

const LENTO_MS = 12000;

export default function PantallaPreparando({ perfil, objetivos, onContinuar }) {
  const t = useT();
  const [estado, setEstado] = useState("cargando"); // "cargando" | "listo" | "error"
  const [lento, setLento] = useState(false);

  useEffect(() => {
    let vivo = true;
    prepararEntrenadorEnSegundoPlano({ perfil, objetivos })
      .then(() => { if (vivo) setEstado("listo"); }, () => { if (vivo) setEstado("error"); });
    const tl = setTimeout(() => { if (vivo) setLento(true); }, LENTO_MS);
    return () => { vivo = false; clearTimeout(tl); };
  }, []);

  const terminado = estado !== "cargando";
  const Icono = estado === "listo" ? Check : estado === "error" ? AlertTriangle : Dumbbell;
  const pasos = [
    { texto: t("preparando.paso_perfil"), estado: "hecho" },
    { texto: t("preparando.paso_ficha"), estado: estado === "cargando" ? "activo" : estado === "listo" ? "hecho" : "fallo" },
    { texto: t("preparando.paso_saludo"), estado: estado === "listo" ? "hecho" : "pendiente" },
  ];

  return (
    <div className={styles.pagina}>
      <div className={styles.centro} aria-live="polite" aria-busy={!terminado}>
        <div className={[styles.icono, styles[estado]].join(" ")}>
          {!terminado && <span className={styles.anillo} aria-hidden="true" />}
          <Icono key={estado} aria-hidden="true" className={terminado ? styles.iconoFin : undefined} />
        </div>
        <h1 className={styles.titulo}>{estado === "cargando" ? t("preparando.titulo") : t("preparando.listo_titulo")}</h1>
        <p className={styles.sub}>
          {estado === "cargando" ? t(lento ? "preparando.lento" : "preparando.sub_fondo")
            : estado === "listo" ? t("preparando.listo_sub") : t("preparando.error_sub")}
        </p>
        <ol className={`${styles.pasos} nai-escalonada`} aria-label={t("preparando.pasos")}>
          {pasos.map((p) => (
            <li key={p.texto} className={styles[p.estado]} aria-current={p.estado === "activo" ? "step" : undefined}>
              <span className={styles.marca} aria-hidden="true">
                {p.estado === "hecho" ? <Check key="hecho" /> : p.estado === "fallo" ? <AlertTriangle /> : p.estado === "activo" ? <span className={styles.giro} /> : null}
              </span>
              {p.texto}
            </li>
          ))}
        </ol>
      </div>
      <Button size="lg" fullWidth onClick={onContinuar}>{t("preparando.continuar")}</Button>
    </div>
  );
}
