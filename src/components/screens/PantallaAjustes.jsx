// ═══════════════════════════════════════════════════════
// AJUSTES: lista agrupada estándar con sub-vistas (idioma, notificaciones,
// historial de versiones). Misma lógica que antes.
// ═══════════════════════════════════════════════════════
import { useState, useEffect, useRef } from "react";
import {
  Globe, User, History, Code2, Check, KeyRound, Smartphone, Bell, Trash2, Plus, Heart, ExternalLink,
} from "lucide-react";
import { useIdioma, useT, IDIOMAS } from "../../lib/i18n.jsx";
import { useAtras } from "../../lib/back.jsx";
import { ICONOS, ICONO_POR_DEFECTO, getIconoActual, cambiarIcono, soportaCambioIcono } from "../../lib/appIcon.js";
import {
  soportaNotificaciones, getConfigNotif, setConfigNotif, reprogramar,
  permisoConcedido, pedirPermiso, abrirAjustesNotif,
  getConfigCoach, setConfigCoach, reprogramarCoach,
} from "../../lib/notificaciones.js";
import OptimizacionAndroid from "../ui/OptimizacionAndroid.jsx";
import TopBar from "../ui/TopBar.jsx";
import Button from "../ui/Button.jsx";
import IconButton from "../ui/IconButton.jsx";
import Banner from "../ui/Banner.jsx";
import Switch from "../ui/Switch.jsx";
import Disclosure from "../ui/Disclosure.jsx";
import ListRow, { ListGroup } from "../ui/ListRow.jsx";
import SelectorTema from "../ui/SelectorTema.jsx";
import styles from "./PantallaAjustes.module.css";

export const VERSION_APP = "1.5.2";
const URL_PORTFOLIO = "https://l0p3z26.github.io/portfolio";
const URL_GITHUB = "https://github.com/l0p3z26/NutriAI";
// Enlace de donaciones (PayPal.Me del autor).
const URL_PAYPAL = "https://paypal.me/DiegoL0pez";

const VERSIONES = [
  { v: "1.5.2", tituloKey: "hist.1_5_2.titulo", cuerpoKey: "hist.1_5_2.cuerpo", nuevo: true },
  { v: "1.5.1", tituloKey: "hist.1_5_1.titulo", cuerpoKey: "hist.1_5_1.cuerpo" },
  { v: "1.5.0", tituloKey: "hist.1_5_0.titulo", cuerpoKey: "hist.1_5_0.cuerpo" },
  { v: "1.4.1", tituloKey: "hist.1_4_1.titulo", cuerpoKey: "hist.1_4_1.cuerpo" },
  { v: "1.4.0", tituloKey: "hist.1_4_0.titulo", cuerpoKey: "hist.1_4_0.cuerpo" },
  { v: "1.3.0", tituloKey: "hist.1_3_0.titulo", cuerpoKey: "hist.1_3_0.cuerpo" },
  { v: "1.2.0", tituloKey: "hist.1_2_0.titulo", cuerpoKey: "hist.1_2_0.cuerpo" },
  { v: "1.1.0", tituloKey: "hist.1_1_0.titulo", cuerpoKey: "hist.1_1_0.cuerpo" },
  { v: "1.0.1", tituloKey: "hist.1_0_1.titulo", cuerpoKey: "hist.1_0_1.cuerpo" },
  { v: "1.0.0", tituloKey: "hist.1_0_0.titulo", cuerpoKey: "hist.1_0_0.cuerpo" },
];

const abrirEnlace = (url) => {
  try { window.open(url, "_system"); } catch { /* no-op */ }
};

// Hora escrita en dos campos numéricos (HH : MM), como antes: con el teclado
// numérico y salto automático al minuto.
function CampoHora({ h, m, onH, onM, onBlur, minutoRef, etiqueta }) {
  const t = useT();
  return (
    <div className={styles.hora} role="group" aria-label={etiqueta}>
      <input type="text" inputMode="numeric" value={h} maxLength={2} placeholder="HH" aria-label={t("notif.hh")}
        onChange={(e) => onH(e.target.value)} onBlur={onBlur} className={styles.horaInput} />
      <span className={styles.dosPuntos} aria-hidden="true">:</span>
      <input ref={minutoRef} type="text" inputMode="numeric" value={m} maxLength={2} placeholder="MM" aria-label={t("notif.mm")}
        onChange={(e) => onM(e.target.value)} onBlur={onBlur} className={styles.horaInput} />
    </div>
  );
}

export default function PantallaAjustes({ onVolver, onConexion }) {
  const t = useT();
  const { idioma, setIdioma } = useIdioma();
  const [vista, setVista] = useState("menu"); // "menu" | "idioma" | "historial"
  // VERSIONES[0] es siempre la más nueva (se añade al principio en cada release),
  // así que esto no hay que tocarlo a mano en cada versión.
  const [abierta, setAbierta] = useState(VERSIONES[0]?.v || null);

  // Selector de icono (solo Android): desplegable al final.
  const mostrarIconos = soportaCambioIcono();
  const [iconoActual, setIconoActual] = useState(null);
  const [iconoAbierto, setIconoAbierto] = useState(false);
  const [cambiandoIcono, setCambiandoIcono] = useState(false);
  const [iconoMsg, setIconoMsg] = useState(null);

  // Notificaciones (solo Android).
  const mostrarNotif = soportaNotificaciones();
  const [notifCfg, setNotifCfg] = useState(null);
  const [notifPermiso, setNotifPermiso] = useState(true);
  const [nuevaH, setNuevaH] = useState("");   // hora escrita (HH)
  const [nuevaM, setNuevaM] = useState("");   // minuto escrito (MM)
  const minutoRef = useRef(null);             // para saltar auto de HH a MM

  // Resumen diario del entrenador (notificación propia).
  const [coachCfg, setCoachCfg] = useState(null);
  const [coachH, setCoachH] = useState("");
  const [coachM, setCoachM] = useState("");
  const coachMinRef = useRef(null);

  // Cargamos siempre el icono activo para que el logo de esta pantalla coincida
  // con el icono elegido por el usuario (aunque el selector no se muestre).
  useEffect(() => { getIconoActual().then(setIconoActual); }, []);

  useEffect(() => {
    if (!mostrarNotif) return;
    (async () => {
      const cfg = await getConfigNotif();
      setNotifCfg(cfg);
      setNotifPermiso(await permisoConcedido());
      const cc = await getConfigCoach();
      setCoachCfg(cc);
      setCoachH(String(cc.h).padStart(2, "0"));
      setCoachM(String(cc.m).padStart(2, "0"));
    })();
  }, [mostrarNotif]);

  // Aplica y persiste la config del resumen diario del entrenador.
  const aplicarCoach = async (nueva) => {
    setCoachCfg(nueva);
    await setConfigCoach(nueva);
    await reprogramarCoach(nueva);
  };

  const toggleCoach = async () => {
    if (!coachCfg) return;
    const activar = !coachCfg.activado;
    if (activar && !notifPermiso) {
      const ok = await pedirPermiso();
      setNotifPermiso(ok);
      if (!ok) return;
    }
    aplicarCoach({ ...coachCfg, activado: activar });
  };

  const guardarHoraCoach = () => {
    if (!coachCfg) return;
    const h = parseInt(coachH, 10), m = parseInt(coachM, 10);
    if (!(Number.isInteger(h) && h >= 0 && h <= 23 && Number.isInteger(m) && m >= 0 && m <= 59)) return;
    aplicarCoach({ ...coachCfg, h, m });
  };


  const abrirAjustesAndroid = async () => { await abrirAjustesNotif(); };

  // Aplica una config nueva: estado + persistencia + reprogramación real.
  const aplicarNotif = async (nueva) => {
    setNotifCfg(nueva);
    await setConfigNotif(nueva);
    await reprogramar(nueva);
  };

  const toggleNotif = async () => {
    if (!notifCfg) return;
    const activar = !notifCfg.activadas;
    if (activar && !notifPermiso) {
      const ok = await pedirPermiso();
      setNotifPermiso(ok);
      if (!ok) return;
    }
    aplicarNotif({ ...notifCfg, activadas: activar });
  };

  const permitirNotif = async () => {
    const ok = await pedirPermiso();
    setNotifPermiso(ok);
    if (ok && notifCfg) reprogramar(notifCfg);
  };

  // La hora se ESCRIBE (no con reloj): dos campos numéricos HH y MM.
  const soloDig = (v) => v.replace(/\D/g, "").slice(0, 2);
  const horaEscritaValida = () => {
    const h = parseInt(nuevaH, 10), m = parseInt(nuevaM, 10);
    return Number.isInteger(h) && Number.isInteger(m) && h >= 0 && h <= 23 && m >= 0 && m <= 59;
  };

  const anadirHora = async () => {
    if (!notifCfg || !horaEscritaValida()) return;
    const h = parseInt(nuevaH, 10), m = parseInt(nuevaM, 10);
    if (notifCfg.horas.some((x) => x.h === h && x.m === m)) { setNuevaH(""); setNuevaM(""); return; }
    // Asegura el permiso antes de programar (si nunca se pidió, muestra el diálogo).
    if (!notifPermiso) {
      const ok = await pedirPermiso();
      setNotifPermiso(ok);
    }
    const horas = [...notifCfg.horas, { h, m }].sort((a, b) => (a.h * 60 + a.m) - (b.h * 60 + b.m));
    setNuevaH(""); setNuevaM("");
    aplicarNotif({ ...notifCfg, horas });
  };

  const quitarHora = (h, m) =>
    aplicarNotif({ ...notifCfg, horas: notifCfg.horas.filter((x) => !(x.h === h && x.m === m)) });

  const fmtHora = (h, m) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;

  // Logo de "Sobre la app" = preview del icono activo (Clásico / Hoja).
  const logoSrc = ICONOS.find((i) => i.id === (iconoActual || ICONO_POR_DEFECTO))?.preview || "icon-preview-default.png";

  // Atrás de Android: cierra la sub-vista (idioma/historial) antes de salir.
  useAtras(() => { if (vista !== "menu") { setVista("menu"); return true; } return false; });

  const elegirIcono = async (id) => {
    if (id === iconoActual || cambiandoIcono) return;
    setIconoMsg(null); setCambiandoIcono(true);
    try {
      await cambiarIcono(id);
      setIconoActual(id);
      // Reprograma para que el icono de las notificaciones coincida con el nuevo.
      if (notifCfg?.activadas) reprogramar(notifCfg);
      setIconoMsg({ tipo: "ok", texto: t("ajustes.icono.ok") });
    } catch {
      setIconoMsg({ tipo: "error", texto: t("ajustes.icono.error") });
    } finally { setCambiandoIcono(false); }
  };

  const volver = () => (vista === "menu" ? onVolver() : setVista("menu"));
  const nombreIcono = (ic) => t(`ajustes.icono.${ic.id}`);

  // ── Sub-vista: idioma ──
  if (vista === "idioma") {
    return (
      <div className={styles.pagina} key={vista}>
        <TopBar title={t("idioma.titulo")} subtitle={t("idioma.sub")} onBack={volver} />
        <div className={`${styles.contenido} nai-entra`}>
          <div className={styles.opciones} role="radiogroup" aria-label={t("idioma.titulo")}>
            {IDIOMAS.map((i) => {
              const activo = i.code === idioma;
              return (
                <button key={i.code} type="button" role="radio" aria-checked={activo} lang={i.code}
                  className={[styles.opcion, activo && styles.opcionActiva].filter(Boolean).join(" ")} onClick={() => setIdioma(i.code)}>
                  <span>{i.nombre}</span>
                  {activo && <Check aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ── Sub-vista: historial ──
  if (vista === "historial") {
    return (
      <div className={styles.pagina} key={vista}>
        <TopBar title={t("hist.titulo")} onBack={volver} />
        <div className={`${styles.contenido} nai-entra`}>
          <ul className={`${styles.versiones} nai-escalonada`}>
            {VERSIONES.map((ver) => {
              const desplegada = abierta === ver.v;
              return (
                <li key={ver.v} className={styles.version}>
                  <button type="button" className={styles.versionCab} aria-expanded={desplegada} onClick={() => setAbierta(desplegada ? null : ver.v)}>
                    <span className={styles.versionNum}>v{ver.v}</span>
                    <span className={styles.versionTitulo}>{t(ver.tituloKey)}</span>
                    {ver.nuevo && <span className={styles.nuevo}>{t("hist.nuevo")}</span>}
                    <span className={[styles.flecha, desplegada && styles.flechaAbierta].filter(Boolean).join(" ")} aria-hidden="true" />
                  </button>
                  {desplegada && <p className={styles.versionCuerpo}>{t(ver.cuerpoKey)}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    );
  }

  // ── Sub-vista: notificaciones ──
  if (vista === "notificaciones" && notifCfg) {
    return (
      <div className={styles.pagina} key={vista}>
        <TopBar title={t("notif.titulo")} onBack={volver} />
        <div className={`${styles.contenido} nai-entra`}>
          <p className={styles.texto}>{t("notif.sub")}</p>

          {!notifPermiso && (
            <Banner tone="warning" title={t("notif.permiso_titulo")}
              action={<Button variant="secondary" onClick={permitirNotif}>{t("notif.permiso_boton")}</Button>}>
              {t("notif.permiso_texto")}
            </Banner>
          )}

          <section className={styles.bloque}>
            <div className={styles.tarjeta}>
              <Switch label={t("notif.activar")} checked={notifCfg.activadas} onChange={toggleNotif} />
            </div>
            {notifCfg.activadas && (
              <>
                <h2 className={styles.h2}>{t("notif.horas")}</h2>
                {notifCfg.horas.length === 0 ? (
                  <p className={styles.texto}>{t("notif.sin_horas")}</p>
                ) : (
                  <ul className={styles.horas}>
                    {notifCfg.horas.map(({ h, m }) => (
                      <li key={`${h}:${m}`} className={styles.horaFila}>
                        <Bell aria-hidden="true" className={styles.horaIcono} />
                        <span className={styles.horaTexto}>{fmtHora(h, m)}</span>
                        <IconButton icon={<Trash2 />} label={`${t("notif.eliminar")} ${fmtHora(h, m)}`} onClick={() => quitarHora(h, m)} className={styles.quitar} />
                      </li>
                    ))}
                  </ul>
                )}
                <div className={styles.anadir}>
                  <CampoHora etiqueta={t("notif.anadir")} h={nuevaH} m={nuevaM} minutoRef={minutoRef}
                    onH={(v) => { const d = soloDig(v); setNuevaH(d); if (d.length === 2) minutoRef.current?.focus(); }}
                    onM={(v) => setNuevaM(soloDig(v))} />
                  <Button icon={<Plus />} onClick={anadirHora} disabled={!horaEscritaValida()} className={styles.anadirBoton}>{t("notif.anadir")}</Button>
                </div>
                <p className={styles.ayuda}>{t("notif.hora_ayuda")}</p>
              </>
            )}
            <Button variant="secondary" icon={<Smartphone />} onClick={abrirAjustesAndroid}>{t("notif.abrir_ajustes")}</Button>
          </section>

          {coachCfg && (
            <section className={styles.bloque} aria-labelledby="aj-coach">
              <h2 id="aj-coach" className={styles.h2}>{t("notif.coach_seccion")}</h2>
              <p className={styles.texto}>{t("notif.coach_sub")}</p>
              <div className={styles.tarjeta}>
                <Switch label={t("notif.coach_activar")} checked={coachCfg.activado} onChange={toggleCoach} />
              </div>
              {coachCfg.activado && (
                <>
                  <p className={styles.etiqueta}>{t("notif.coach_hora")}</p>
                  <div className={styles.anadir}>
                    <CampoHora etiqueta={t("notif.coach_hora")} h={coachH} m={coachM} minutoRef={coachMinRef} onBlur={guardarHoraCoach}
                      onH={(v) => { const d = soloDig(v); setCoachH(d); if (d.length === 2) coachMinRef.current?.focus(); }}
                      onM={(v) => setCoachM(soloDig(v))} />
                    <Button icon={<Check />} onClick={guardarHoraCoach} className={styles.anadirBoton}>{t("notif.coach_guardar")}</Button>
                  </div>
                </>
              )}
            </section>
          )}

          <section className={styles.bloque} aria-labelledby="aj-optim">
            <h2 id="aj-optim" className={styles.h2}>{t("optim.seccion")}</h2>
            <p className={styles.texto}>{t("optim.seccion_sub")}</p>
            <OptimizacionAndroid />
          </section>
        </div>
      </div>
    );
  }

  // ── Vista principal ──
  const rango = `${VERSIONES[VERSIONES.length - 1].v} - ${VERSIONES[0].v}`;
  return (
    <div className={styles.pagina} key={vista}>
      <TopBar title={t("ajustes.titulo")} onBack={volver} />
      <div className={`${styles.contenido} nai-entra`}>
        <ListGroup title={t("ajustes.apariencia")}>
          <div className={styles.tema}><SelectorTema iconos={false} /></div>
        </ListGroup>

        <ListGroup title={t("ajustes.config")}>
          {onConexion && <ListRow icon={<KeyRound />} title={t("ajustes.ia")} subtitle={t("ajustes.ia.sub")} chevron onClick={onConexion} />}
          <ListRow icon={<Globe />} title={t("ajustes.idioma")} subtitle={IDIOMAS.find((i) => i.code === idioma)?.nombre || t("ajustes.idioma.sub")} chevron onClick={() => setVista("idioma")} />
          {mostrarNotif && <ListRow icon={<Bell />} title={t("ajustes.notif")} subtitle={t("ajustes.notif.sub")} chevron onClick={() => setVista("notificaciones")} />}
        </ListGroup>

        {mostrarIconos && (
          <Disclosure icon={<Smartphone />} title={t("ajustes.icono")} subtitle={t("ajustes.icono.sub")} open={iconoAbierto} onToggle={setIconoAbierto}>
            <div className={styles.iconos} role="radiogroup" aria-label={t("ajustes.icono")}>
              {ICONOS.map((ic) => {
                const activo = ic.id === iconoActual;
                return (
                  <button key={ic.id} type="button" role="radio" aria-checked={activo} disabled={cambiandoIcono} onClick={() => elegirIcono(ic.id)}
                    className={[styles.icono, activo && styles.iconoActivo].filter(Boolean).join(" ")}>
                    <img src={ic.preview} alt="" width={60} height={60} />
                    <span>{nombreIcono(ic)}</span>
                    {activo && <Check className={styles.iconoCheck} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <div aria-live="polite">
              {iconoMsg && <Banner tone={iconoMsg.tipo === "ok" ? "success" : "danger"}>{iconoMsg.texto}</Banner>}
            </div>
            <p className={styles.ayuda}>{t("ajustes.icono.aviso")}</p>
          </Disclosure>
        )}

        <ListGroup title={t("ajustes.sobre")}>
          <div className={styles.app}>
            <img src={logoSrc} alt="" width={56} height={56} className={styles.logo} />
            <div className={styles.appTextos}>
              <span className={styles.appNombre}>NutriAI</span>
              <span className={styles.appSub}>{t("ajustes.por")} l0p3z.26 · {t("ajustes.version")} {VERSION_APP}</span>
            </div>
          </div>
          <ListRow icon={<History />} title={t("ajustes.historial")} subtitle={rango} chevron onClick={() => setVista("historial")} />
          <ListRow icon={<User />} title={t("ajustes.dev")} subtitle={t("ajustes.dev.sub")} trailing={<ExternalLink className={styles.externo} aria-hidden="true" />} onClick={() => abrirEnlace(URL_PORTFOLIO)} />
          <ListRow icon={<Code2 />} title={t("ajustes.fuente")} subtitle={t("ajustes.fuente.sub")} trailing={<ExternalLink className={styles.externo} aria-hidden="true" />} onClick={() => abrirEnlace(URL_GITHUB)} />
          <ListRow icon={<Heart />} title={t("ajustes.donar")} subtitle={t("ajustes.donar.sub")} trailing={<ExternalLink className={styles.externo} aria-hidden="true" />} onClick={() => abrirEnlace(URL_PAYPAL)} />
        </ListGroup>

        <button type="button" className={styles.contacto} onClick={() => abrirEnlace(URL_PORTFOLIO)}>{t("ajustes.contacto")}</button>
      </div>
    </div>
  );
}
