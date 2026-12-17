// ═══════════════════════════════════════════════════════
// ENTRENADOR — conversaciones con el entrenador (pestaña)
// ═══════════════════════════════════════════════════════
// Dos vistas en la misma pantalla: la lista de conversaciones (con la barra
// inferior) y una conversación abierta (sin barra; el campo queda justo encima
// del teclado). El contexto (perfil, macros de hoy, ficha aprendida) lo inyecta
// coach.js en cada mensaje; la memoria es común a todas las conversaciones.
import { useState, useEffect, useRef, useCallback } from "react";
import { Send, Trash2, Dumbbell, Plus, MessageSquare } from "lucide-react";
import { useT, useIdioma } from "../../lib/i18n.jsx";
import { useAtras } from "../../lib/back.jsx";
import { traducirError } from "../../lib/apiKey.js";
import {
  getConversaciones, getPreparacionEnCurso, crearConversacion, borrarConversacion, enviarMensajeCoach,
} from "../../lib/coach.js";
import TopBar from "../ui/TopBar.jsx";
import Button from "../ui/Button.jsx";
import IconButton from "../ui/IconButton.jsx";
import Card from "../ui/Card.jsx";
import Banner from "../ui/Banner.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import Skeleton from "../ui/Skeleton.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import styles from "./PantallaChat.module.css";

export default function PantallaChat({ perfil, objetivos, comidas, convInicial, onVolver }) {
  const t = useT();
  const { locale } = useIdioma();
  const [convs, setConvs] = useState([]);
  const [activa, setActiva] = useState(null);   // conversación abierta (objeto) o null → lista
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [aBorrar, setABorrar] = useState(null);   // id pendiente de confirmar
  // El saludo inicial puede estar preparándose aún en segundo plano (alta).
  const [saludoEnCamino, setSaludoEnCamino] = useState(() => !!getPreparacionEnCurso());
  const finRef = useRef(null);
  const inputRef = useRef(null);

  const recargar = useCallback(async () => setConvs(await getConversaciones()), []);

  // Atrás: si hay una conversación abierta, vuelve a la lista; si no, sale.
  useAtras(() => { if (activa) { setActiva(null); return true; } onVolver(); return true; });

  // Con una conversación abierta se oculta la barra inferior en el móvil.
  useEffect(() => {
    if (!activa) return;
    document.documentElement.dataset.sinBarra = "";
    return () => { delete document.documentElement.dataset.sinBarra; };
  }, [activa]);

  // Al abrir: cargar las conversaciones. (Los resúmenes/avisos del entrenador
  // están en Avisos, que es un sitio aparte.)
  useEffect(() => {
    (async () => {
      const l = await getConversaciones();
      setConvs(l);
      // Si venimos de Avisos ("hablar sobre el día"), abrir esa conversación.
      if (convInicial) {
        const c = l.find((x) => x.id === convInicial);
        if (c) setActiva(c);
      }
      setCargando(false);
    })();
    const prep = getPreparacionEnCurso();
    let vivo = true;
    if (prep) prep.catch(() => {}).finally(async () => {
      if (!vivo) return;
      setSaludoEnCamino(false);
      setConvs(await getConversaciones());
    });
    return () => { vivo = false; };
  }, []);

  const irAlFinal = useCallback(() => { finRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, []);
  useEffect(() => { if (activa) irAlFinal(); }, [activa, enviando, irAlFinal]);

  const abrirNueva = async () => {
    setError(null);
    const conv = await crearConversacion();
    await recargar();
    setActiva(conv);
  };

  const borrar = async (id) => {
    await borrarConversacion(id);
    await recargar();
    if (activa?.id === id) setActiva(null);
  };

  const enviar = async () => {
    const msg = texto.trim();
    if (!msg || enviando || !activa) return;
    setError(null);
    setTexto("");
    // Optimista: pinta el mensaje del usuario al momento.
    setActiva((c) => ({ ...c, mensajes: [...c.mensajes, { rol: "user", texto: msg, ts: Date.now() }] }));
    setEnviando(true);
    try {
      const { conversacion } = await enviarMensajeCoach(activa.id, msg, { perfil, objetivos, comidasHoy: comidas });
      setActiva(conversacion);
      await recargar();
    } catch (e) {
      setError(traducirError(e));
      const fresca = (await getConversaciones()).find((c) => c.id === activa.id);
      if (fresca) setActiva(fresca);
    } finally {
      setEnviando(false);
      inputRef.current?.focus();
    }
  };

  const alTeclado = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar(); } };

  const dialogo = (
    <ConfirmDialog open={!!aBorrar} destructive icon={<Trash2 />} title={t("chat.borrar")} message={t("chat.borrar_confirm")}
      confirmLabel={t("buzon.borrar")} onCancel={() => setABorrar(null)}
      onConfirm={() => { const id = aBorrar; setABorrar(null); borrar(id); }} />
  );

  // ── VISTA LISTA ──────────────────────────────────────────────────────────
  if (!activa) {
    return (
      <div className={styles.pagina} key="lista">
        <TopBar title={t("nav.entrenador")} subtitle={t("chat.sub")} />
        <div className={`${styles.contenido} nai-entra`}>
          <Button size="lg" fullWidth icon={<Plus />} onClick={abrirNueva}>{t("chat.nueva")}</Button>

          {cargando ? (
            <div className={styles.cargando} aria-busy="true" aria-label={t("comun.cargando")}>
              <Skeleton variant="rect" /><Skeleton variant="rect" />
            </div>
          ) : convs.length === 0 && saludoEnCamino ? (
            <Card><div className={styles.saludoEnCamino} role="status">
              <span className={styles.puntos} aria-hidden="true"><span /><span /><span /></span>
              {t("chat.preparando_saludo")}
            </div></Card>
          ) : convs.length === 0 ? (
            <Card><EmptyState icon={<Dumbbell />} title={t("chat.vacio_titulo")}>{t("chat.vacio_sub")}</EmptyState></Card>
          ) : (
            <ul className={`${styles.lista} nai-escalonada`}>
              {convs.map((c) => {
                const ultimo = c.mensajes[c.mensajes.length - 1];
                return (
                  <li key={c.id} className={styles.fila}>
                    <button type="button" className={styles.abrir} onClick={() => { setError(null); setActiva(c); }}>
                      <span className={styles.icono} aria-hidden="true"><MessageSquare /></span>
                      <span className={styles.textos}>
                        <span className={styles.titulo}>{c.titulo}</span>
                        <span className={styles.ultimo}>{ultimo ? ultimo.texto : t("chat.vacia")}</span>
                        <span className={styles.fecha}>{new Date(c.actualizado).toLocaleDateString(locale, { day: "numeric", month: "short" })}</span>
                      </span>
                    </button>
                    <IconButton icon={<Trash2 />} label={`${t("chat.borrar")}: ${c.titulo}`} onClick={() => setABorrar(c.id)} className={styles.borrar} />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {dialogo}
      </div>
    );
  }

  // ── VISTA CONVERSACIÓN ───────────────────────────────────────────────────
  return (
    <div className={styles.conversacion} key={activa.id}>
      <TopBar title={activa.titulo} subtitle={t("chat.titulo")} onBack={() => setActiva(null)}
        actions={<IconButton icon={<Trash2 />} label={t("chat.borrar")} onClick={() => setABorrar(activa.id)} />} />

      <div className={styles.mensajes} role="log" aria-live="polite">
        {activa.mensajes.map((m, i) => {
          const mio = m.rol === "user";
          return (
            <div key={i} className={mio ? styles.filaMia : styles.filaSuya}>
              <div className={mio ? styles.burbujaMia : styles.burbujaSuya}>{m.texto}</div>
            </div>
          );
        })}

        {enviando && (
          <div className={styles.filaSuya}>
            <div className={`${styles.burbujaSuya} ${styles.pensando}`}>
              <span className={styles.puntos} aria-hidden="true"><span /><span /><span /></span> {t("chat.pensando")}
            </div>
          </div>
        )}
        {error && <Banner tone="danger">{error}</Banner>}
        <div ref={finRef} />
      </div>

      <div className={styles.composer}>
        <label htmlFor="chat-texto" className="sr-only">{t("chat.placeholder")}</label>
        <textarea id="chat-texto" ref={inputRef} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={alTeclado}
          rows={1} placeholder={t("chat.placeholder")} disabled={enviando} className={styles.input} />
        <IconButton variant="filled" icon={<Send />} label={t("chat.enviar")} onClick={enviar}
          disabled={enviando || !texto.trim()} className={texto.trim() && !enviando ? styles.enviarOn : undefined} />
      </div>
      {dialogo}
    </div>
  );
}
