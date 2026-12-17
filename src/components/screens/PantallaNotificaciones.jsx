// ═══════════════════════════════════════════════════════
// AVISOS del entrenador (campana de Hoy)
// ═══════════════════════════════════════════════════════
// Resúmenes que el entrenador envía, por fecha. Solo lectura: "Hablar sobre
// esto" abre una conversación nueva en Entrenador.
import { useState, useEffect } from "react";
import { Trash2, MessageCircle, Bell } from "lucide-react";
import { useT, useIdioma } from "../../lib/i18n.jsx";
import { useAtras } from "../../lib/back.jsx";
import { traducirError } from "../../lib/apiKey.js";
import {
  getResumenes, borrarResumen, marcarCoachLeido,
  hayResumenPendiente, generarResumenDiario,
} from "../../lib/coach.js";
import TopBar from "../ui/TopBar.jsx";
import Card from "../ui/Card.jsx";
import Button from "../ui/Button.jsx";
import IconButton from "../ui/IconButton.jsx";
import Banner from "../ui/Banner.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import Skeleton from "../ui/Skeleton.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import styles from "./PantallaNotificaciones.module.css";

export default function PantallaNotificaciones({ perfil, objetivos, comidas, onHablar, onVolver }) {
  const t = useT();
  const { locale } = useIdioma();
  const [resumenes, setResumenes] = useState([]);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [aBorrar, setABorrar] = useState(null);

  useAtras(() => { onVolver(); return true; });

  // Al abrir: marcar leído (apaga el punto rojo) y, si la notificación diaria
  // dejó un resumen pendiente, generarlo ahora y añadirlo al buzón.
  useEffect(() => {
    (async () => {
      marcarCoachLeido();
      setResumenes(await getResumenes());
      if (await hayResumenPendiente()) {
        setGenerando(true);
        try {
          await generarResumenDiario({ perfil, objetivos, comidasHoy: comidas });
          setResumenes(await getResumenes());
        } catch (e) {
          setError(traducirError(e));
        } finally { setGenerando(false); }
      }
      setCargando(false);
    })();
  }, []);

  const borrar = async (id) => {
    await borrarResumen(id);
    setResumenes(await getResumenes());
  };

  return (
    <div className={styles.pagina}>
      <TopBar title={t("hoy.avisos")} subtitle={t("buzon.sub")} onBack={onVolver} />
      <div className={`${styles.contenido} nai-entra`} aria-live="polite">
        {generando && (
          <Card className={styles.generando}><span className={styles.spinner} aria-hidden="true" />{t("buzon.generando")}</Card>
        )}
        {error && <Banner tone="danger">{error}</Banner>}

        {cargando ? (
          <div className={styles.cargando} aria-busy="true" aria-label={t("comun.cargando")}><Skeleton variant="rect" /><Skeleton variant="rect" /></div>
        ) : resumenes.length === 0 && !generando ? (
          <Card><EmptyState icon={<Bell />} title={t("buzon.vacio_titulo")}>{t("buzon.vacio_sub")}</EmptyState></Card>
        ) : (
          <ul className={`${styles.lista} nai-escalonada`}>
            {resumenes.map((r) => (
              <li key={r.id}>
                <Card as="article" className={styles.aviso}>
                  <header className={styles.cabecera}>
                    <div className={styles.titulos}>
                      <h2 className={styles.titulo}>{t("buzon.resumen")}</h2>
                      <time className={styles.fecha} dateTime={new Date(r.ts).toISOString()}>
                        {new Date(r.ts).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })}
                      </time>
                    </div>
                    <IconButton icon={<Trash2 />} label={t("buzon.borrar")} onClick={() => setABorrar(r.id)} className={styles.borrar} />
                  </header>
                  <p className={styles.texto}>{r.texto}</p>
                  {onHablar && (
                    <Button variant="secondary" icon={<MessageCircle />} onClick={() => onHablar(r)} className={styles.hablar}>{t("buzon.hablar")}</Button>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
      <ConfirmDialog open={!!aBorrar} destructive icon={<Trash2 />} title={t("buzon.borrar_confirm")}
        confirmLabel={t("buzon.borrar")} onCancel={() => setABorrar(null)}
        onConfirm={() => { const id = aBorrar; setABorrar(null); borrar(id); }} />
    </div>
  );
}
