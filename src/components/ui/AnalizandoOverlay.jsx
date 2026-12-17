import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PenLine } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import styles from "./AnalizandoOverlay.module.css";

// Pantalla completa mientras la IA analiza: la foto (o un icono si es texto) y
// mensajes de lo que está pasando, sin porcentajes inventados.
export default function AnalizandoOverlay({ imagen, modo = "foto" }) {
  const t = useT();
  const [fase, setFase] = useState(0);
  useEffect(() => {
    const a = setTimeout(() => setFase(1), 2500);
    const b = setTimeout(() => setFase(2), 20000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  const msg = fase === 0 ? t(modo === "foto" ? "analizando.enviando_foto" : "analizando.enviando_texto")
    : fase === 1 ? t("analizando.identificando") : t("analizando.lento");
  return createPortal(
    <div className={styles.root} role="dialog" aria-modal="true" aria-label={t("analizar.analizando")}>
      {imagen ? <img src={imagen} alt="" className={styles.foto} /> : <div className={styles.sinFoto}><PenLine aria-hidden="true" /></div>}
      <div className={styles.panel}>
        <span className={styles.spinner} aria-hidden="true" />
        <p className={styles.msg} role="status" aria-live="polite"><span key={fase} className="nai-entra">{msg}</span></p>
      </div>
    </div>,
    document.body
  );
}
