// ═══════════════════════════════════════════════════════
// BIENVENIDA: una promesa, un ejemplo real de análisis y un solo botón
// ═══════════════════════════════════════════════════════
import { useState } from "react";
import { Globe, ChevronDown, Check, ShieldCheck } from "lucide-react";
import { useIdioma, useT, IDIOMAS } from "../../lib/i18n.jsx";
import Button from "../ui/Button.jsx";
import Contador from "../ui/Contador.jsx";
import Card from "../ui/Card.jsx";
import BottomSheet from "../ui/BottomSheet.jsx";
import SelectorTema from "../ui/SelectorTema.jsx";
import ConfidenceBadge from "../ui/ConfidenceBadge.jsx";
import MacroSplitBar from "../ui/MacroSplitBar.jsx";
import styles from "./PantallaBienvenida.module.css";

// Ejemplo fijo (no llama a la IA): cómo se ve un resultado.
const EJEMPLO = { kcal: 585, p: 42, c: 41, g: 27 };

export default function PantallaBienvenida({ onEmpezar }) {
  const t = useT();
  const { idioma, setIdioma, locale } = useIdioma();
  const [selectorAbierto, setSelectorAbierto] = useState(false);
  const idiomaActual = IDIOMAS.find((i) => i.code === idioma)?.nombre || "Español";
  const nf = new Intl.NumberFormat(locale);

  return (
    <div className={styles.pagina}>
      <div className={styles.arriba}>
        <span className={styles.marca}>NutriAI</span>
        <Button variant="secondary" icon={<Globe />} iconRight={<ChevronDown />} onClick={() => setSelectorAbierto(true)}
          aria-label={`${t("bienvenida.idioma")}: ${idiomaActual}`} className={styles.idioma}>
          {idiomaActual}
        </Button>
      </div>

      <div className={styles.tema}><SelectorTema /></div>

      <main className={`${styles.centro} nai-escalonada`}>
        <h1 className={styles.titulo}>{t("bienvenida.titulo")}</h1>
        <p className={styles.sub}>{t("bienvenida.sub")}</p>

        <figure className={styles.ejemplo} aria-label={t("bienvenida.ejemplo")}>
          <figcaption className={styles.ejemploEtiqueta}>{t("bienvenida.ejemplo")}</figcaption>
          <Card padding="lg" className={styles.tarjeta}>
            <div className={styles.cab}>
              <span className={styles.plato}>{t("bienvenida.ejemplo_plato")}</span>
              <ConfidenceBadge level="high" />
            </div>
            <p className={styles.kcal}><span className={styles.kcalNum}><Contador valor={EJEMPLO.kcal} formato={nf.format} /></span> <span className={styles.kcalUd}>kcal</span></p>
            <MacroSplitBar protein={EJEMPLO.p} carbs={EJEMPLO.c} fat={EJEMPLO.g} />
          </Card>
        </figure>
      </main>

      <div className={`${styles.abajo} nai-entra`}>
        <Button size="lg" fullWidth onClick={onEmpezar}>{t("bienvenida.boton")}</Button>
        <p className={styles.local}><ShieldCheck aria-hidden="true" />{t("bienvenida.local")}</p>
      </div>

      <BottomSheet open={selectorAbierto} onClose={() => setSelectorAbierto(false)} title={t("bienvenida.idioma")}>
        <div className={styles.idiomas} role="radiogroup" aria-label={t("bienvenida.idioma")}>
          {IDIOMAS.map((i) => {
            const activo = i.code === idioma;
            return (
              <button key={i.code} type="button" role="radio" aria-checked={activo} lang={i.code}
                className={[styles.idiomaOpcion, activo && styles.idiomaActivo].filter(Boolean).join(" ")}
                onClick={() => { setIdioma(i.code); setSelectorAbierto(false); }}>
                <span>{i.nombre}</span>
                {activo && <Check aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
}
