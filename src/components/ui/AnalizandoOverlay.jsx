import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, PenLine, X } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import Button from "./Button.jsx";
import styles from "./AnalizandoOverlay.module.css";

// Pantalla completa mientras la IA analiza: la foto (o un icono si es texto),
// los pasos reales (la foto o la descripción ya están listas; la IA trabaja;
// falta el resultado), los segundos que lleva y un mensaje de lo que pasa. Sin
// porcentajes inventados: no se sabe cuánto falta, se dice lo que se sabe.
// `relevo`: la IA va lenta y se está probando también otro modelo.
// `onCancelar`: si llega, se puede cancelar el análisis en curso.
export default function AnalizandoOverlay({ imagen, modo = "foto", relevo = false, onCancelar }) {
  const t = useT();
  const [seg, setSeg] = useState(0);
  useEffect(() => {
    const inicio = Date.now();
    const i = setInterval(() => setSeg(Math.floor((Date.now() - inicio) / 1000)), 1000);
    return () => clearInterval(i);
  }, []);
  const fase = relevo ? "relevo" : seg < 3 ? "enviando" : seg < 20 ? "identificando" : "lento";
  const msg = fase === "relevo" ? t("analizando.relevo")
    : fase === "enviando" ? t(modo === "foto" ? "analizando.enviando_foto" : "analizando.enviando_texto")
    : fase === "identificando" ? t("analizando.identificando") : t("analizando.lento");
  const pasos = [
    { texto: t(modo === "foto" ? "analizando.paso_foto" : "analizando.paso_texto"), estado: "hecho" },
    { texto: t("analizando.paso_ia"), estado: "activo" },
    { texto: t("analizando.paso_resultado"), estado: "pendiente" },
  ];
  return createPortal(
    <div className={styles.root} role="dialog" aria-modal="true" aria-label={t("analizar.analizando")}>
      {imagen ? <img src={imagen} alt="" className={styles.foto} /> : <div className={styles.sinFoto}><PenLine aria-hidden="true" /></div>}
      <div className={styles.panel}>
        <ol className={`${styles.pasos} nai-escalonada`} aria-label={t("analizando.pasos")}>
          {pasos.map((p) => (
            <li key={p.texto} className={styles[p.estado]} aria-current={p.estado === "activo" ? "step" : undefined}>
              <span className={styles.marca} aria-hidden="true">
                {p.estado === "hecho" ? <Check /> : p.estado === "activo" ? <span className={styles.spinner} /> : null}
              </span>
              <span className={styles.pasoTexto}>{p.texto}</span>
              {p.estado === "activo" && <span className={styles.seg} aria-hidden="true">{t("analizando.segundos", { n: seg })}</span>}
            </li>
          ))}
        </ol>
        <p className={styles.msg} role="status" aria-live="polite"><span key={fase} className="nai-entra">{msg}</span></p>
        {onCancelar && (
          <Button variant="secondary" fullWidth icon={<X />} onClick={onCancelar}>{t("analizando.cancelar")}</Button>
        )}
      </div>
    </div>,
    document.body
  );
}
