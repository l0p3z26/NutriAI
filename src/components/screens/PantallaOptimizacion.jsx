// ═══════════════════════════════════════════════════════
// OPTIMIZACIÓN (alta, solo Android)
// ═══════════════════════════════════════════════════════
// Tras conectar la IA: sugiere activar el inicio automático y la batería sin
// restricciones. "Continuar" solo se habilita cuando AMBAS están activadas;
// mientras tanto muestra "Esperando a la activación". "Activar más tarde"
// continúa igualmente.
import { useState } from "react";
import { BellRing } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import OptimizacionAndroid from "../ui/OptimizacionAndroid.jsx";
import Button from "../ui/Button.jsx";
import ActionBar, { espacioActionBar } from "../ui/ActionBar.jsx";
import styles from "./PantallaOptimizacion.module.css";

export default function PantallaOptimizacion({ onContinuar }) {
  const t = useT();
  const [estado, setEstado] = useState({ inicio: false, bateria: false });
  const ambas = estado.inicio && estado.bateria;

  return (
    <div className={styles.pagina}>
      <div className={`${styles.contenido} nai-entra`}>
        <span className={styles.icono} aria-hidden="true"><BellRing /></span>
        <h1 className={styles.titulo}>{t("optim.titulo")}</h1>
        <p className={styles.sub}>{t("optim.sub")}</p>
        <OptimizacionAndroid onEstado={setEstado} />
        <div className={espacioActionBar} style={{ height: 136 }} />
      </div>
      <ActionBar>
        <div className={styles.botones}>
          <Button size="lg" onClick={ambas ? onContinuar : undefined} disabled={!ambas}>
            {ambas ? t("optim.continuar") : t("optim.esperando")}
          </Button>
          <Button variant="secondary" onClick={onContinuar}>{t("optim.mas_tarde")}</Button>
        </div>
      </ActionBar>
    </div>
  );
}
