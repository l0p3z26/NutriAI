// ═══════════════════════════════════════════════════════
// CONECTAR IA (alta y Ajustes → Inteligencia Artificial)
// ═══════════════════════════════════════════════════════
// Una frase sobre qué es la clave, 3 pasos ilustrados, botón a Google AI
// Studio, error concreto al validar y el modelo en "Opciones avanzadas".
// Misma lógica de validación, rotación y guardado que antes.
import { useState, useEffect } from "react";
import { KeyRound, ExternalLink, CheckCircle2, Eye, EyeOff, Trash2, LogIn, Copy, ClipboardPaste, SlidersHorizontal } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import TopBar from "../ui/TopBar.jsx";
import BotonTema from "../ui/BotonTema.jsx";
import Button from "../ui/Button.jsx";
import IconButton from "../ui/IconButton.jsx";
import Banner from "../ui/Banner.jsx";
import TextField from "../ui/TextField.jsx";
import SelectSheet from "../ui/SelectSheet.jsx";
import Disclosure from "../ui/Disclosure.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import ActionBar, { espacioActionBar } from "../ui/ActionBar.jsx";
import styles from "./PantallaConexion.module.css";
import {
  getApiKey, setApiKey, getModelo, setModelo,
  getApiKeys, addApiKey, removeApiKey, estadoClave,
  validarClaveYModelo, MODELOS_GEMINI, MODELO_PERSONALIZADO, MODELO_POR_DEFECTO,
} from "../../lib/apiKey.js";

const URL_AISTUDIO = "https://aistudio.google.com/apikey";

// Enmascara una clave dejando ver solo los últimos 4 caracteres.
const enmascarar = (k) => (k && k.length > 8 ? `${"•".repeat(k.length - 4)}${k.slice(-4)}` : k);

// ¿El modelo guardado es uno de la lista, o uno escrito a mano?
const esDeLista = (m) => MODELOS_GEMINI.some((o) => o.v === m && o.v !== MODELO_PERSONALIZADO);

export default function PantallaConexion({ onListo, onVolver, modoAjustes = false }) {
  const t = useT();
  const [clave, setClave] = useState("");
  const [claveGuardada, setClaveGuardada] = useState("");   // la que ya estaba (para no re-pedirla)
  const [verClave, setVerClave] = useState(false);
  const [opcionModelo, setOpcionModelo] = useState(MODELO_POR_DEFECTO); // valor del desplegable
  const [modeloManual, setModeloManual] = useState("");                 // ID a mano si "Otro"
  const [validando, setValidando] = useState(false);
  const [error, setError] = useState("");
  const [okMsg, setOkMsg] = useState("");
  const [cargado, setCargado] = useState(false);
  const [claves, setClaves] = useState([]);   // lista completa (modo ajustes)

  const recargarClaves = async () => setClaves(await getApiKeys());

  // Precarga: en modo ajustes (o si el usuario ya tenía clave) rellenamos estado.
  useEffect(() => {
    (async () => {
      const [k, m] = [await getApiKey(), await getModelo()];
      setClaveGuardada(k);
      if (esDeLista(m)) { setOpcionModelo(m); }
      else { setOpcionModelo(MODELO_PERSONALIZADO); setModeloManual(m); }
      await recargarClaves();
      setCargado(true);
    })();
  }, []);

  const modeloElegido = opcionModelo === MODELO_PERSONALIZADO ? modeloManual.trim() : opcionModelo;
  // En ajustes, si el usuario no reescribe la clave, se reutiliza la guardada.
  const claveEfectiva = clave.trim() || claveGuardada;

  const validarYContinuar = async () => {
    setError(""); setOkMsg("");
    if (opcionModelo === MODELO_PERSONALIZADO && !modeloManual.trim()) {
      setError(t("conexion.err_modelo")); return;
    }

    // Onboarding: valida una clave para empezar y continúa.
    if (!modoAjustes) {
      if (!claveEfectiva) { setError(t("conexion.err_clave")); return; }
      setValidando(true);
      const res = await validarClaveYModelo({ apiKey: claveEfectiva, modelo: modeloElegido });
      if (!res.ok) { setError(res.error); setValidando(false); return; }
      await addApiKey(claveEfectiva);
      await setModelo(modeloElegido);
      setValidando(false);
      onListo?.();
      return;
    }

    // Ajustes: guarda el modelo y AÑADE la clave escrita (si hay) a la lista.
    await setModelo(modeloElegido);
    const nueva = clave.trim();
    if (!nueva) { await recargarClaves(); setOkMsg(t("conexion.modelo_guardado")); return; }
    setValidando(true);
    const res = await validarClaveYModelo({ apiKey: nueva, modelo: modeloElegido });
    if (!res.ok) { setError(res.error); setValidando(false); return; }
    await addApiKey(nueva);
    await recargarClaves();
    setClave(""); setValidando(false);
    setOkMsg(t("conexion.clave_anadida"));
  };

  // Quitar una clave pide confirmación (antes se quitaba al momento).
  const [aQuitar, setAQuitar] = useState(null);
  const quitarClave = async (key) => {
    await removeApiKey(key);
    await recargarClaves();
  };

  if (!cargado) return null;

  const tieneClave = !!claveGuardada;
  const placeholderClave = (!modoAjustes && tieneClave && !clave) ? enmascarar(claveGuardada) : "AIza…";

  // Etiquetas de modelo traducidas (los nombres de producto se mantienen; solo
  // se traduce el sufijo "(recomendado)" y la opción "Otro").
  const opcionesModelo = MODELOS_GEMINI.map((o) => {
    if (o.v === MODELO_PERSONALIZADO) return { value: o.v, label: t("conexion.modelo_otro") };
    // Para el modelo por defecto: nombre real (de MODELOS_GEMINI) + "(recomendado)"
    // traducido. Antes estaba fijado a "Gemini 3.5 Flash", que quedó obsoleto.
    if (o.v === MODELO_POR_DEFECTO) {
      const base = o.l.replace(/\s*\([^)]*\)\s*$/, "");
      return { value: o.v, label: `${base} (${t("conexion.recomendado")})` };
    }
    return { value: o.v, label: o.l };
  });

  // El error del modelo se muestra en su campo; el resto, en el de la clave.
  const errModelo = !!error && error === t("conexion.err_modelo");
  const pasos = [
    { icono: <LogIn />, texto: t("conexion.paso1") },
    { icono: <Copy />, texto: t("conexion.paso23") },
    { icono: <ClipboardPaste />, texto: t("conexion.paso4") },
  ];

  return (
    <div className={styles.pagina}>
      <TopBar title={modoAjustes ? t("conexion.titulo_aj") : t("conexion.titulo")}
        subtitle={modoAjustes ? t("ajustes.ia") : t("conexion.kicker")} onBack={onVolver} actions={<BotonTema />} />
      <div className={`${styles.contenido} nai-entra`}>
        <p className={styles.queEs}>{t("conexion.que_es")}</p>

        <section aria-labelledby="cx-pasos" className={styles.bloque}>
          <h2 id="cx-pasos" className={styles.h2}>{t("conexion.tutorial")}</h2>
          <ol className={`${styles.pasos} nai-escalonada`}>
            {pasos.map((p, i) => (
              <li key={i} className={styles.paso}>
                <span className={styles.pasoIcono} aria-hidden="true">{p.icono}<span className={styles.pasoNum}>{i + 1}</span></span>
                <span className={styles.pasoTexto}>{p.texto}</span>
              </li>
            ))}
          </ol>
          <Button variant="secondary" icon={<ExternalLink />} onClick={() => { try { window.open(URL_AISTUDIO, "_blank", "noopener"); } catch { /* no-op */ } }}>
            {t("conexion.abrir")}
          </Button>
        </section>

        {modoAjustes && (
          <section aria-labelledby="cx-claves" className={styles.bloque}>
            <h2 id="cx-claves" className={styles.h2}>{t("conexion.claves_titulo")}</h2>
            {claves.length === 0 ? (
              <p className={styles.nota}>{t("conexion.sin_claves")}</p>
            ) : (
              <ul className={`${styles.claves} nai-escalonada`}>
                {claves.map((k) => {
                  const est = estadoClave(k);
                  return (
                    <li key={k.key} className={styles.clave}>
                      <KeyRound aria-hidden="true" className={styles.claveIcono} />
                      <span className={styles.claveTexto}>{enmascarar(k.key)}</span>
                      <span className={`${styles.estado} ${styles[est] || ""}`}>{t(`conexion.estado.${est}`)}</span>
                      <IconButton icon={<Trash2 />} label={`${t("conexion.quitar")} ${k.key.slice(-4)}`} onClick={() => setAQuitar(k.key)} className={styles.quitar} />
                    </li>
                  );
                })}
              </ul>
            )}
            <p className={styles.nota}>{t("conexion.claves_nota")}</p>
          </section>
        )}

        <div className={styles.bloque}>
          <TextField label={modoAjustes ? t("conexion.anadir_otra") : t("conexion.clave_label")}
            type={verClave ? "text" : "password"} value={clave} onChange={(e) => { setClave(e.target.value); setError(""); }}
            placeholder={placeholderClave} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
            hint={!modoAjustes && tieneClave && !clave ? t("conexion.ya_clave") : t("conexion.aviso_txt")}
            error={(!errModelo && error) || undefined}
            trailing={<IconButton icon={verClave ? <EyeOff /> : <Eye />} label={verClave ? t("conexion.ocultar") : t("conexion.ver")} onClick={() => setVerClave((v) => !v)} />} />
          <div aria-live="polite">{okMsg && <Banner tone="success">{okMsg}</Banner>}</div>
        </div>

        <Disclosure icon={<SlidersHorizontal />} title={t("conexion.avanzadas")} subtitle={t("conexion.modelo_label")} defaultOpen={modoAjustes}>
          <div className={styles.bloque}>
            <SelectSheet label={t("conexion.modelo_label")} value={opcionModelo} options={opcionesModelo}
              onChange={(v) => { setOpcionModelo(v); if (v !== MODELO_PERSONALIZADO) setModelo(v); }} />
            {opcionModelo === MODELO_PERSONALIZADO && (
              <TextField label={t("conexion.modelo_ph")} value={modeloManual} onChange={(e) => setModeloManual(e.target.value)}
                autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} hint={t("conexion.modelo_nota")} error={errModelo ? error : undefined} />
            )}
          </div>
        </Disclosure>

        <p className={styles.privacidad}>{t("conexion.privacidad")}</p>
        <div className={espacioActionBar} />
      </div>

      <ActionBar>
        <Button size="lg" icon={<CheckCircle2 />} onClick={validarYContinuar} loading={validando} disabled={validando}>
          {validando ? t("conexion.validando") : (modoAjustes ? t("conexion.anadir_clave") : t("conexion.continuar"))}
        </Button>
      </ActionBar>

      <ConfirmDialog open={!!aQuitar} destructive icon={<Trash2 />} title={t("conexion.quitar_q")} message={t("conexion.quitar_msg")}
        confirmLabel={t("conexion.quitar")} onCancel={() => setAQuitar(null)}
        onConfirm={() => { const k = aQuitar; setAQuitar(null); quitarClave(k); }} />
    </div>
  );
}
