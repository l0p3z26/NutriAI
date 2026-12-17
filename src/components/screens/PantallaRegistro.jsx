// ═══════════════════════════════════════════════════════
// HISTORIAL (antes "Registro"): totales del día, comidas e importar/exportar
// ═══════════════════════════════════════════════════════
// Misma lógica que antes (exportar JSON, importar con confirmación y recarga).
import { useState, useRef } from "react";
import { Upload, Download, Inbox, FileUp } from "lucide-react";
import { useT, useIdioma } from "../../lib/i18n.jsx";
import { calcConsumido } from "../../lib/nutrition.js";
import { sg, ss, guardarComidas, KEYS } from "../../lib/storage.js";
import TopBar from "../ui/TopBar.jsx";
import Card from "../ui/Card.jsx";
import MacroBar from "../ui/MacroBar.jsx";
import Banner from "../ui/Banner.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import ListRow, { ListGroup } from "../ui/ListRow.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import ComidaFila from "./hoy/ComidaFila.jsx";
import DetalleComida from "./hoy/DetalleComida.jsx";
import styles from "./PantallaRegistro.module.css";

// Cuánto se pasa del objetivo (redondeado), o 0. El exceso se dice con texto, no solo con color.
const exceso = (v, obj) => Math.max(0, Math.round(Number(v) || 0) - Math.round(Number(obj) || 0));

export default function PantallaRegistro({ comidas, objetivos, onEliminar, onFeedback }) {
  const t = useT();
  const { locale } = useIdioma();
  const con = calcConsumido(comidas);

  const [importError, setImportError] = useState(null);
  const [importOk, setImportOk]    = useState(false);
  const [pendiente, setPendiente]  = useState(null);   // datos leídos, a la espera de confirmar
  const [detalleId, setDetalleId]  = useState(null);
  const importRef = useRef(null);

  const exportar = () => {
    // Exportar perfil + objetivos + historial completo de comidas
    sg(KEYS.PERFIL).then(perfil => sg(KEYS.OBJETIVOS).then(objetivos => sg(KEYS.COMIDAS).then(todasComidas => {
      const datos = JSON.stringify({
        version: 1,
        exportadoEn: new Date().toISOString(),
        perfil, objetivos,
        comidas: todasComidas ?? [],
      }, null, 2);
      const blob = new Blob([datos], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `nutriai-${new Date().toISOString().split("T")[0]}.json`;
      a.click(); URL.revokeObjectURL(url);
    })));
  };

  const importar = async (archivo) => {
    setImportError(null); setImportOk(false);
    if (!archivo) return;
    try {
      const texto = await archivo.text();
      const datos = JSON.parse(texto);
      if (!datos.perfil || !datos.objetivos)
        throw new Error(t("registro.err_perfil"));
      // Antes de sobrescribir los datos actuales se pide confirmación.
      setPendiente(datos);
    } catch (e) {
      setImportError(e.message || t("registro.err_invalido"));
    }
  };

  const confirmarImportar = async () => {
    const datos = pendiente;
    setPendiente(null);
    if (!datos) return;
    try {
      await ss(KEYS.PERFIL,   datos.perfil);
      await ss(KEYS.OBJETIVOS, datos.objetivos);
      // Con miniaturas que no caben, se importan las comidas sin ellas.
      if (Array.isArray(datos.comidas)) await guardarComidas(datos.comidas);
      else await ss(KEYS.COMIDAS, datos.comidas ?? []);
      setImportOk(true);
      setTimeout(() => window.location.reload(), 1200);
    } catch (e) {
      setImportError(e.message || t("registro.err_invalido"));
    }
  };

  const ordenadas = [...comidas].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const detalle = comidas.find((m) => m.id === detalleId) || null;

  return (
    <div className={styles.pagina}>
      <TopBar title={t("nav.historial")} subtitle={new Date().toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })} />
      <input ref={importRef} type="file" accept=".json" hidden onChange={e => { importar(e.target.files[0]); e.target.value = ""; }} />

      <div className={`${styles.layout} nai-entra`}>
        <div className={styles.columna}>
          <div aria-live="polite" className={styles.avisos}>
            {importOk && <Banner tone="success">{t("registro.importado")}</Banner>}
            {importError && <Banner tone="danger" onDismiss={() => setImportError(null)}>{importError}</Banner>}
          </div>
          <section aria-labelledby="hist-totales">
            <h2 id="hist-totales" className={styles.h2}>{t("registro.totales")}</h2>
            <Card className={styles.totales}>
              <MacroBar macro="energy" label={t("registro.calorias")} value={con.caloriesKcal} target={objetivos.caloriesKcal} unit="kcal"
                detail={exceso(con.caloriesKcal, objetivos.caloriesKcal) ? `+${exceso(con.caloriesKcal, objetivos.caloriesKcal)} ${t("hoy.por_encima")}` : null} />
              <MacroBar macro="protein" label={t("macro.proteina")} value={con.proteinG} target={objetivos.proteinG}
                detail={exceso(con.proteinG, objetivos.proteinG) ? t("hoy.g_por_encima", { n: exceso(con.proteinG, objetivos.proteinG) }) : null} />
              <MacroBar macro="carbs" label={t("macro.carbos")} value={con.carbohydratesG} target={objetivos.carbohydratesG}
                detail={exceso(con.carbohydratesG, objetivos.carbohydratesG) ? t("hoy.g_por_encima", { n: exceso(con.carbohydratesG, objetivos.carbohydratesG) }) : null} />
              <MacroBar macro="fat" label={t("macro.grasa")} value={con.fatG} target={objetivos.fatG}
                detail={exceso(con.fatG, objetivos.fatG) ? t("hoy.g_por_encima", { n: exceso(con.fatG, objetivos.fatG) }) : null} />
            </Card>
          </section>
        </div>

        <div className={styles.columna}>
          <section aria-labelledby="hist-comidas">
            <h2 id="hist-comidas" className={styles.h2}>{t("registro.comidas_n", { n: comidas.length })}</h2>
            {comidas.length === 0 ? (
              <Card><EmptyState icon={<Inbox />} title={t("registro.sin_comidas")} /></Card>
            ) : (
              <ul className={`${styles.lista} nai-escalonada`}>
                {ordenadas.map((m) => <li key={m.id}><ComidaFila comida={m} onClick={() => setDetalleId(m.id)} /></li>)}
              </ul>
            )}
          </section>

          <ListGroup title={t("historial.datos")}>
            <ListRow icon={<Upload />} title={t("registro.importar")} subtitle={t("historial.importar_sub")} onClick={() => importRef.current?.click()} chevron />
            <ListRow icon={<Download />} title={t("registro.exportar")} subtitle={t("historial.exportar_sub")} onClick={exportar} chevron />
          </ListGroup>
        </div>
      </div>

      <DetalleComida comida={detalle} onClose={() => setDetalleId(null)} onEliminar={onEliminar} onFeedback={onFeedback} />
      <ConfirmDialog open={!!pendiente} icon={<FileUp />} title={t("registro.importar_q")} message={t("cuenta.reemplazo")}
        confirmLabel={t("registro.importar")} onCancel={() => setPendiente(null)} onConfirm={confirmarImportar} />
    </div>
  );
}
