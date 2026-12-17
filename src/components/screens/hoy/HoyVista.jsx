// ═══════════════════════════════════════════════════════
// HOY — vista (sin estado de la app)
// ═══════════════════════════════════════════════════════
// Responde en un segundo a "¿cuánto me queda?": anillo con las kcal restantes,
// tres barras de macros y las comidas agrupadas por momento del día. Tocar una
// comida abre su detalle (saciedad y eliminar). "Reiniciar día" está en el menú
// secundario y pide confirmación.
import { useState } from "react";
import { Bell, CircleUser, Info, MoreVertical, RotateCcw, Camera, Inbox, Repeat } from "lucide-react";
import { useT, useIdioma } from "../../../lib/i18n.jsx";
import { calcConsumido } from "../../../lib/nutrition.js";
import TopBar from "../../ui/TopBar.jsx";
import BotonTema from "../../ui/BotonTema.jsx";
import IconButton from "../../ui/IconButton.jsx";
import Card from "../../ui/Card.jsx";
import ProgressRing from "../../ui/ProgressRing.jsx";
import MacroBar from "../../ui/MacroBar.jsx";
import Banner from "../../ui/Banner.jsx";
import Button from "../../ui/Button.jsx";
import EmptyState from "../../ui/EmptyState.jsx";
import BottomSheet from "../../ui/BottomSheet.jsx";
import ConfirmDialog from "../../ui/ConfirmDialog.jsx";
import ListRow from "../../ui/ListRow.jsx";
import Contador from "../../ui/Contador.jsx";
import MealTypeIcon from "../../ui/MealTypeIcon.jsx";
import ComidaFila from "./ComidaFila.jsx";
import DetalleComida from "./DetalleComida.jsx";
import styles from "./HoyVista.module.css";

const ORDEN = ["desayuno", "comida", "merienda", "cena", "postre"];
const r = (n) => (Number.isFinite(n) ? Math.round(n) : 0);

export default function HoyVista({
  objetivos, comidas, coachNoLeido = false, hayFrecuentesSinConfigurar = false,
  onAnalizar, onAvisos, onPerfil, onEliminar, onFeedback, onReiniciar, onFrecuentes, recienGuardada = null,
}) {
  const t = useT();
  const { locale } = useIdioma();
  const nf = new Intl.NumberFormat(locale);
  const [detalleId, setDetalleId] = useState(null);
  const [info, setInfo] = useState(false);
  const [menu, setMenu] = useState(false);
  const [confirmar, setConfirmar] = useState(false);

  const con = calcConsumido(comidas);
  const objetivo = r(objetivos.caloriesKcal);
  const consumido = r(con.caloriesKcal);
  const restante = objetivo - consumido;
  const pasado = restante < 0;

  // Movimiento: al entrar, el anillo, las barras y las cifras se llenan desde 0.
  // Tras guardar una comida, desde lo que había antes, y la comida nueva se
  // destaca (sin la entrada escalonada, para que su sitio no se mueva).
  const nuevaId = recienGuardada?.id ?? null;
  const antes = nuevaId ? calcConsumido(recienGuardada.previas ?? []) : null;
  const antesKcal = antes ? r(antes.caloriesKcal) : 0;
  const restanteAntes = antes ? objetivo - antesKcal : objetivo;

  const grupos = [...ORDEN, null]
    .map((tipo) => ({ tipo, items: comidas.filter((m) => (tipo ? m.mealType === tipo : !ORDEN.includes(m.mealType))) }))
    .filter((g) => g.items.length);
  const detalle = comidas.find((m) => m.id === detalleId) || null;

  return (
    <div className={styles.pagina}>
      <TopBar
        title={t("nav.hoy")}
        subtitle={new Date().toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })}
        actions={<>
          <BotonTema />
          <IconButton icon={<Bell />} label={coachNoLeido ? t("hoy.avisos_nuevos") : t("hoy.avisos")} badge={coachNoLeido} onClick={onAvisos} />
          <IconButton icon={<CircleUser />} label={t("hoy.perfil_ajustes")} onClick={onPerfil} />
        </>}
      />

      <div className={[styles.layout, !nuevaId && "nai-entra"].filter(Boolean).join(" ")}>
        <div className={[styles.resumen, !nuevaId && "nai-escalonada"].filter(Boolean).join(" ")}>
          <Card padding="lg" className={styles.hero}>
            <IconButton icon={<Info />} label={t("hoy.sobre_estimacion")} onClick={() => setInfo(true)} className={styles.info} />
            <div className={styles.heroFila}>
              <div className={styles.heroTextos}>
                <span className={[styles.cifra, pasado && styles.cifraPasada].filter(Boolean).join(" ")}>
                  {pasado
                    ? <>+<Contador valor={-restante} desde={Math.max(0, -restanteAntes)} formato={nf.format} /></>
                    : <Contador valor={restante} desde={Math.max(0, restanteAntes)} formato={nf.format} />}
                </span>
                <span className={styles.cifraLabel}>{pasado ? t("hoy.por_encima") : t("hoy.restantes")}</span>
                <p className={styles.consumido}>{t("hoy.consumido_de", { a: nf.format(consumido), b: nf.format(objetivo) })}</p>
              </div>
              <ProgressRing value={consumido} max={objetivo} size={112} stroke={11} from={antesKcal}
                label={t("hoy.anillo", { a: nf.format(consumido), b: nf.format(objetivo) })}>
                <span className={styles.pct}>{Math.round(objetivo > 0 ? (consumido / objetivo) * 100 : 0)}%</span>
                <span className={styles.pctLabel}>{t("hoy.del_dia")}</span>
              </ProgressRing>
            </div>
            {pasado && <p className={styles.superado}>{t("hoy.superado")}</p>}
          </Card>

          <div className={styles.macros3}>
            {[
              ["protein", "macro.proteina", con.proteinG, objetivos.proteinG, antes?.proteinG],
              ["carbs", "macro.carbos", con.carbohydratesG, objetivos.carbohydratesG, antes?.carbohydratesG],
              ["fat", "macro.grasa", con.fatG, objetivos.fatG, antes?.fatG],
            ].map(([m, clave, v, obj, previo]) => (
              <Card key={m} padding="sm" className={styles.macroCard}>
                <MacroBar compact stacked macro={m} label={t(clave)} value={v} target={obj} from={previo ?? 0}
                  detail={r(v) > r(obj) ? t("hoy.g_por_encima", { n: r(v) - r(obj) }) : null} />
              </Card>
            ))}
          </div>

          {objetivos.lowWarn && <Banner tone="warning">{t("inicio.low_warn")}</Banner>}
        </div>

        <section className={styles.comidas} aria-labelledby="hoy-comidas">
          <div className={styles.cabecera}>
            <h2 id="hoy-comidas" className={styles.h2}>{t("inicio.comidas_hoy")}</h2>
            {comidas.length > 0 && <IconButton icon={<MoreVertical />} label={t("hoy.mas_opciones")} onClick={() => setMenu(true)} />}
          </div>

          {comidas.length === 0 ? (
            <Card>
              <EmptyState icon={<Inbox />} title={t("inicio.sin_comidas")}
                action={<Button icon={<Camera />} onClick={onAnalizar}>{t("inicio.analizar")}</Button>} />
            </Card>
          ) : grupos.map((g) => (
            <div key={g.tipo || "otras"} className={styles.grupo}>
              <h3 className={styles.h3}>
                {g.tipo && <MealTypeIcon type={g.tipo} size={16} />}
                {g.tipo ? t(`comida.tipo.${g.tipo}`) : t("hoy.otras")}
              </h3>
              <ul className={[styles.lista, !nuevaId && "nai-escalonada"].filter(Boolean).join(" ")}>
                {g.items.map((m) => (
                  <li key={m.id}>
                    <ComidaFila comida={m} onClick={() => setDetalleId(m.id)}
                      nueva={m.id === nuevaId} vuelo={m.id === nuevaId ? recienGuardada?.vuelo : null} />
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {hayFrecuentesSinConfigurar && onFrecuentes && (
            <ListRow icon={<Repeat />} title={t("hoy.config_frecuente")} chevron onClick={onFrecuentes} className={styles.frecuentes} />
          )}
        </section>
      </div>

      {/* Detalle de una comida */}
      <DetalleComida comida={detalle} onClose={() => setDetalleId(null)} onEliminar={onEliminar} onFeedback={onFeedback} />

      {/* Aviso de estimaciones */}
      <BottomSheet open={info} onClose={() => setInfo(false)} title={t("hoy.sobre_estimacion")}>
        <p className={styles.infoTxt}>{t("inicio.info")}</p>
      </BottomSheet>

      {/* Menú secundario */}
      <BottomSheet open={menu} onClose={() => setMenu(false)} title={t("hoy.mas_opciones")}>
        <ListRow icon={<RotateCcw />} title={t("inicio.reiniciar")} destructive onClick={() => { setMenu(false); setConfirmar(true); }} />
      </BottomSheet>

      <ConfirmDialog open={confirmar} destructive icon={<RotateCcw />}
        title={t("hoy.reiniciar_q")} message={t("hoy.reiniciar_msg")} confirmLabel={t("hoy.reiniciar_btn")}
        onCancel={() => setConfirmar(false)} onConfirm={() => { setConfirmar(false); onReiniciar?.(); }} />
    </div>
  );
}
