// ═══════════════════════════════════════════════════════
// PERFIL: objetivo diario, tus datos, accesos y copia de seguridad
// ═══════════════════════════════════════════════════════
// La copia de seguridad es una sub-pantalla dentro de Perfil (atrás vuelve a
// Perfil). Misma lógica que antes: exportarBackup / leerArchivoBackup /
// restaurarBackup con las mismas categorías.
import { useState, useRef } from "react";
import {
  Pencil, DatabaseBackup, Download, Upload, ShieldCheck, KeyRound, Repeat, Settings, Check, RotateCcw,
} from "lucide-react";
import { useT, useIdioma } from "../../lib/i18n.jsx";
import { useAtras } from "../../lib/back.jsx";
import {
  exportarBackup, leerArchivoBackup, restaurarBackup,
  CATEGORIAS, seleccionPorDefecto,
} from "../../lib/backup.js";
import TopBar from "../ui/TopBar.jsx";
import Card from "../ui/Card.jsx";
import Button from "../ui/Button.jsx";
import Banner from "../ui/Banner.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import ListRow, { ListGroup } from "../ui/ListRow.jsx";
import ActionBar, { espacioActionBar } from "../ui/ActionBar.jsx";
import styles from "./PantallaCuenta.module.css";

export default function PantallaCuenta({ perfil, objetivos, onEditar, onVolver, onDatosImportados, onFrecuentes, onAjustes }) {
  const t = useT();
  const { locale } = useIdioma();
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const [vista, setVista] = useState("perfil");   // "perfil" | "backup"
  const [msg, setMsg] = useState(null);
  const [pendiente, setPendiente] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [seleccion, setSeleccion] = useState(seleccionPorDefecto());
  const fileRef = useRef(null);

  // Atrás: desde la copia de seguridad vuelve a Perfil; si no, sigue el mapa de la app.
  useAtras(() => { if (vista === "backup") { setVista("perfil"); setMsg(null); return true; } return false; });

  const alternar = (id) => setSeleccion((s) => ({ ...s, [id]: !s[id] }));
  const algoSeleccionado = Object.values(seleccion).some(Boolean);

  const exportar = async () => {
    if (!algoSeleccionado) return;
    setMsg(null); setOcupado(true);
    try {
      const r = await exportarBackup(seleccion);
      setMsg({ tipo: "ok", texto: r.via === "download" ? t("cuenta.msg.descarga") : t("cuenta.msg.elige") });
    } catch {
      setMsg({ tipo: "error", texto: t("cuenta.msg.export_err") });
    } finally { setOcupado(false); }
  };

  const alElegirArchivo = async (e) => {
    const file = e.target.files?.[0];
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    setMsg(null);
    try {
      setPendiente(await leerArchivoBackup(file));
    } catch {
      setMsg({ tipo: "error", texto: t("cuenta.msg.leer_err") });
    }
  };

  const confirmarImportar = async () => {
    try {
      await restaurarBackup(pendiente);
      setPendiente(null);
      setMsg({ tipo: "ok", texto: t("cuenta.msg.restaurado") });
      onDatosImportados?.();
    } catch {
      setPendiente(null);
      setMsg({ tipo: "error", texto: t("cuenta.msg.restaurar_err") });
    }
  };

  const fechaPendiente = pendiente?.exportadoEn
    ? new Date(pendiente.exportadoEn).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })
    : null;

  // ── SUB-PANTALLA: COPIA DE SEGURIDAD ─────────────────────────────────────
  if (vista === "backup") {
    return (
      <div className={styles.pagina} key={vista}>
        <TopBar title={t("cuenta.backup")} subtitle={t("cuenta.backup_sub")} onBack={() => { setVista("perfil"); setMsg(null); }} />
        <div className={`${styles.contenido} nai-entra`}>
          <p className={styles.texto}>{t("cuenta.backup_desc")}</p>
          <div aria-live="polite">
            {msg && <Banner tone={msg.tipo === "ok" ? "success" : "danger"} onDismiss={() => setMsg(null)}>{msg.texto}</Banner>}
          </div>

          <fieldset className={styles.grupo}>
            <legend className={styles.legend}>{t("cuenta.que_exportar")}</legend>
            <div className={styles.casillas}>
              {CATEGORIAS.map((cat) => {
                const activo = !!seleccion[cat.id];
                return (
                  <label key={cat.id} className={[styles.casilla, activo && styles.marcada, activo && cat.sensible && styles.sensible].filter(Boolean).join(" ")}>
                    <input type="checkbox" checked={activo} onChange={() => alternar(cat.id)} className={styles.input} />
                    <span className={styles.caja} aria-hidden="true">{activo && <Check />}</span>
                    <span className={styles.casillaTextos}>
                      <span className={styles.casillaTitulo}>{cat.sensible && <KeyRound className={styles.llave} aria-hidden="true" />}{t(`cuenta.cat.${cat.id}`)}</span>
                      <span className={styles.casillaSub}>{t(`cuenta.cat.${cat.id}.sub`)}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {seleccion.claves && <Banner tone="warning">{t("cuenta.cat.claves_aviso")}</Banner>}
          </fieldset>

          <Button variant="secondary" icon={<Upload />} onClick={() => fileRef.current?.click()}>{t("cuenta.importar")}</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={alElegirArchivo} hidden />

          <p className={styles.privacidad}><ShieldCheck aria-hidden="true" />{t("cuenta.privacidad")}</p>
          <div className={espacioActionBar} />
        </div>
        <ActionBar>
          <Button size="lg" icon={<Download />} onClick={exportar} loading={ocupado} disabled={ocupado || !algoSeleccionado}>
            {ocupado ? t("cuenta.exportando") : t("cuenta.exportar")}
          </Button>
        </ActionBar>
        <ConfirmDialog open={!!pendiente} icon={<RotateCcw />} title={t("cuenta.restaurar_q")}
          message={`${fechaPendiente ? t("cuenta.copia_fecha", { fecha: fechaPendiente }) : ""}${t("cuenta.reemplazo")}`}
          confirmLabel={t("cuenta.restaurar")} onCancel={() => setPendiente(null)} onConfirm={confirmarImportar} />
      </div>
    );
  }

  // ── PERFIL ───────────────────────────────────────────────────────────────
  const datos = [
    { k: "dato.edad",      v: perfil?.age != null ? `${nf.format(perfil.age)} ${t("cuenta.anos")}` : "—" },
    { k: "dato.sexo",      v: perfil?.sex ? t(`sexo.${perfil.sex}`) : "—" },
    { k: "dato.altura",    v: perfil?.heightCm != null ? `${nf.format(perfil.heightCm)} cm` : "—" },
    { k: "dato.peso",      v: perfil?.weightKg != null ? `${nf.format(perfil.weightKg)} kg` : "—" },
    { k: "dato.actividad", v: perfil?.activityLevel ? t(`act.${perfil.activityLevel}`) : "—" },
    { k: "dato.objetivo",  v: perfil?.goal ? t(`obj.${perfil.goal}`) : "—" },
  ];
  const r = (n) => Math.round(Number(n) || 0);

  return (
    <div className={styles.pagina} key={vista}>
      <TopBar title={t("nav.perfil")} onBack={onVolver} />
      <div className={`${styles.contenido} nai-entra`}>
        <Card padding="lg" className={styles.objetivo}>
          <span className={styles.objetivoTitulo}>{t("perfil.objetivo_diario")}</span>
          <p className={styles.kcal}><span className={styles.kcalNum}>{nf.format(r(objetivos?.caloriesKcal))}</span> <span className={styles.kcalUd}>{t("cuenta.kcal_dia")}</span></p>
          <dl className={styles.macros}>
            <div className={styles.p}><dt>{t("macro.proteina")}</dt><dd>{r(objetivos?.proteinG)} g</dd></div>
            <div className={styles.c}><dt>{t("macro.carbos")}</dt><dd>{r(objetivos?.carbohydratesG)} g</dd></div>
            <div className={styles.g}><dt>{t("macro.grasa")}</dt><dd>{r(objetivos?.fatG)} g</dd></div>
          </dl>
        </Card>

        <section aria-labelledby="perfil-datos" className={styles.seccion}>
          <div className={styles.seccionCab}>
            <h2 id="perfil-datos" className={styles.h2}>{t("cuenta.tu_perfil")}</h2>
            <Button variant="ghost" icon={<Pencil />} onClick={onEditar}>{t("cuenta.editar")}</Button>
          </div>
          <dl className={styles.datos}>
            {datos.map((d) => <div key={d.k} className={styles.dato}><dt>{t(d.k)}</dt><dd>{d.v}</dd></div>)}
          </dl>
        </section>

        <ListGroup>
          {onFrecuentes && <ListRow icon={<Repeat />} title={t("menu.frecuentes")} subtitle={t("menu.frecuentes.sub")} chevron onClick={onFrecuentes} />}
          <ListRow icon={<DatabaseBackup />} title={t("cuenta.backup")} subtitle={t("cuenta.backup_sub")} chevron onClick={() => { setMsg(null); setVista("backup"); }} />
          {onAjustes && <ListRow icon={<Settings />} title={t("menu.ajustes")} subtitle={t("menu.ajustes.sub")} chevron onClick={onAjustes} />}
        </ListGroup>
        {msg && <Banner tone={msg.tipo === "ok" ? "success" : "danger"} onDismiss={() => setMsg(null)}>{msg.texto}</Banner>}
      </div>
    </div>
  );
}
