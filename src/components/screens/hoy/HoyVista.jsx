// ═══════════════════════════════════════════════════════
// HOY — vista (sin estado de la app)
// ═══════════════════════════════════════════════════════
// Responde en un segundo a "¿cuánto me queda?": anillo con las kcal restantes,
// tres barras de macros y las comidas agrupadas por momento del día. Tocar una
// comida abre su detalle (saciedad y eliminar). "Reiniciar día" está en el menú
// secundario y pide confirmación.
import { useState } from "react";
import { Bell, CircleUser, Info, MoreVertical, RotateCcw, Trash2, Camera, Inbox, Repeat } from "lucide-react";
import { useT, useIdioma } from "../../../lib/i18n.jsx";
import { calcConsumido } from "../../../lib/nutrition.js";
import TopBar from "../../ui/TopBar.jsx";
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
import ConfidenceBadge from "../../ui/ConfidenceBadge.jsx";
import FoodImage from "../../ui/FoodImage.jsx";
import MealTypeIcon from "../../ui/MealTypeIcon.jsx";
import SatietyPicker from "../../ui/SatietyPicker.jsx";
import styles from "./HoyVista.module.css";

const ORDEN = ["desayuno", "comida", "merienda", "cena", "postre"];
const r = (n) => (Number.isFinite(n) ? Math.round(n) : 0);

export default function HoyVista({
  objetivos, comidas, coachNoLeido = false, hayFrecuentesSinConfigurar = false,
  onAnalizar, onAvisos, onPerfil, onEliminar, onFeedback, onReiniciar, onFrecuentes,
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

  const grupos = [...ORDEN, null]
    .map((tipo) => ({ tipo, items: comidas.filter((m) => (tipo ? m.mealType === tipo : !ORDEN.includes(m.mealType))) }))
    .filter((g) => g.items.length);
  const detalle = comidas.find((m) => m.id === detalleId) || null;
  const hora = (iso) => new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

  return (
    <div className={styles.pagina}>
      <TopBar
        title={t("nav.hoy")}
        subtitle={new Date().toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })}
        actions={<>
          <IconButton icon={<Bell />} label={coachNoLeido ? t("hoy.avisos_nuevos") : t("hoy.avisos")} badge={coachNoLeido} onClick={onAvisos} />
          <IconButton icon={<CircleUser />} label={t("hoy.perfil_ajustes")} onClick={onPerfil} />
        </>}
      />

      <div className={styles.layout}>
        <div className={styles.resumen}>
          <Card padding="lg" className={styles.anilloCard}>
            <IconButton icon={<Info />} label={t("hoy.sobre_estimacion")} onClick={() => setInfo(true)} className={styles.info} />
            <ProgressRing value={consumido} max={objetivo} size={208} stroke={16}
              label={t("hoy.anillo", { a: nf.format(consumido), b: nf.format(objetivo) })}>
              <span className={[styles.cifra, pasado && styles.cifraPasada].filter(Boolean).join(" ")}>
                {pasado ? `+${nf.format(-restante)}` : nf.format(restante)}
              </span>
              <span className={styles.cifraLabel}>{pasado ? t("hoy.por_encima") : t("hoy.restantes")}</span>
            </ProgressRing>
            <p className={styles.consumido}>{t("hoy.consumido_de", { a: nf.format(consumido), b: nf.format(objetivo) })}</p>
            {pasado && <p className={styles.superado}>{t("hoy.superado")}</p>}
          </Card>

          <Card className={styles.macros}>
            {[
              ["protein", "macro.proteina", con.proteinG, objetivos.proteinG],
              ["carbs", "macro.carbos", con.carbohydratesG, objetivos.carbohydratesG],
              ["fat", "macro.grasa", con.fatG, objetivos.fatG],
            ].map(([m, clave, v, obj]) => (
              <MacroBar key={m} compact macro={m} label={t(clave)} value={v} target={obj}
                detail={r(v) > r(obj) ? t("hoy.g_por_encima", { n: r(v) - r(obj) }) : null} />
            ))}
          </Card>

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
              <ul className={styles.lista}>
                {g.items.map((m) => (
                  <li key={m.id}>
                    <button type="button" className={styles.fila} onClick={() => setDetalleId(m.id)}>
                      <FoodImage size={44} rounded="md" icon={<MealTypeIcon type={m.mealType} />} />
                      <span className={styles.filaTextos}>
                        <span className={styles.filaArriba}>
                          <span className={styles.nombre}>{m.mealName}</span>
                          <span className={styles.kcal}>{nf.format(r(m.caloriesKcal))} kcal</span>
                        </span>
                        <span className={styles.filaAbajo}>
                          <span>{hora(m.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className={styles.macroTxt}>
                            <span className={styles.p}>{t("abbr.prot")} {r(m.proteinG)}</span>
                            <span className={styles.c}>{t("abbr.carb")} {r(m.carbohydratesG)}</span>
                            <span className={styles.g}>{t("abbr.fat")} {r(m.fatG)}</span>
                          </span>
                        </span>
                      </span>
                    </button>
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
      <BottomSheet open={!!detalle} onClose={() => setDetalleId(null)} title={detalle?.mealName}
        footer={detalle && (
          <Button variant="ghost" icon={<Trash2 />} className={styles.eliminar} fullWidth
            onClick={() => { const id = detalle.id; setDetalleId(null); onEliminar?.(id); }}>
            {t("inicio.eliminar")}
          </Button>
        )}>
        {detalle && (
          <div className={styles.detalle}>
            <div className={styles.detalleMeta}>
              {detalle.mealType && <span className={styles.tipo}><MealTypeIcon type={detalle.mealType} size={16} />{t(`comida.tipo.${detalle.mealType}`)}</span>}
              <span className={styles.metaHora}>{hora(detalle.createdAt)}</span>
              <ConfidenceBadge level={detalle.confidence} />
            </div>
            <div className={styles.detalleCifras}>
              <div className={styles.cifraBox}><strong className={styles.kcalGrande}>{nf.format(r(detalle.caloriesKcal))}</strong><span>kcal</span></div>
              <div className={`${styles.cifraBox} ${styles.p}`}><strong>{r(detalle.proteinG)} g</strong><span>{t("macro.proteina")}</span></div>
              <div className={`${styles.cifraBox} ${styles.c}`}><strong>{r(detalle.carbohydratesG)} g</strong><span>{t("macro.carbos")}</span></div>
              <div className={`${styles.cifraBox} ${styles.g}`}><strong>{r(detalle.fatG)} g</strong><span>{t("macro.grasa")}</span></div>
            </div>
            {detalle.userNote && <p className={styles.nota}>“{detalle.userNote}”</p>}
            {onFeedback && <SatietyPicker value={detalle.satiety} onChange={(v) => onFeedback(detalle.id, v)} />}
          </div>
        )}
      </BottomSheet>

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
