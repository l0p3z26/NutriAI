// ═══════════════════════════════════════════════════════
// PERFIL (alta y edición): 4 pasos con barra de progreso, tarjetas
// seleccionables, teclado numérico y validación en línea. Misma lógica y
// mismos datos guardados que antes.
// ═══════════════════════════════════════════════════════
import { useState, useEffect, useRef } from "react";
import { AlertCircle, Info } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import { edadDesdeFecha } from "../../lib/nutrition.js";
import TopBar from "../ui/TopBar.jsx";
import BotonTema from "../ui/BotonTema.jsx";
import Button from "../ui/Button.jsx";
import NumberField from "../ui/NumberField.jsx";
import TextField from "../ui/TextField.jsx";
import RadioCards from "../ui/RadioCards.jsx";
import ActionBar, { espacioActionBar } from "../ui/ActionBar.jsx";
import styles from "./PantallaPerfil.module.css";

const PERFIL_VACIO = {
  birthDate: "", age: "", sex: "male", heightCm: "", weightKg: "",
  activityLevel: "moderate",
  exerciseDaysPerWeek: "3", exerciseMinutesPerDay: "45",
  trainingType: "none",
  goal: "maintain", targetSpeed: "normal",
  dietPreference: "none", allergies: "",
};

export default function PantallaPerfil({ existente, onGuardar, onVolver }) {
  const t = useT();
  const [paso, setPaso] = useState(0);
  const [p, setP] = useState({ ...PERFIL_VACIO, ...(existente ?? {}) });
  const set = k => v => setP(prev => ({ ...prev, [k]: v }));
  const edadActual = edadDesdeFecha(p.birthDate);
  const edadMal = !!p.birthDate && edadActual != null && (edadActual < 10 || edadActual > 100);

  // Fecha de nacimiento ESCRITA (sin calendario): tres campos DD / MM / AAAA
  // con salto automático al siguiente. birthDate se arma en formato ISO.
  const iniBD = (existente?.birthDate || "").split("-");   // [yyyy, mm, dd]
  const [dia, setDia]   = useState(iniBD[2] || "");
  const [mes, setMes]   = useState(iniBD[1] || "");
  const [anio, setAnio] = useState(iniBD[0] || "");
  const mesRef  = useRef(null);
  const anioRef = useRef(null);
  const digs = (v, n) => v.replace(/\D/g, "").slice(0, n);

  useEffect(() => {
    const ok = dia.length >= 1 && mes.length >= 1 && anio.length === 4;
    const iso = ok ? `${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}` : "";
    setP(prev => (prev.birthDate === iso ? prev : { ...prev, birthDate: iso }));
  }, [dia, mes, anio]);

  const pasos = [
    {
      titulo: t("perfil.p1.titulo"),
      desc: t("perfil.p1.desc"),
      valido: () => p.birthDate && p.heightCm && p.weightKg &&
        edadActual != null && edadActual >= 10 && edadActual <= 100 &&
        Number(p.heightCm) > 0 && Number(p.weightKg) > 0,
      contenido: (
        <>
          <fieldset className={styles.fecha} aria-describedby="perfil-fecha-nota perfil-fecha-err">
            <legend className={styles.legend}>{t("perfil.fecha_nac")}</legend>
            <div className={styles.fechaCampos}>
              <input inputMode="numeric" value={dia} placeholder={t("perfil.dd")} aria-label={t("perfil.dia")} maxLength={2}
                aria-invalid={edadMal || undefined} className={styles.fechaInput}
                onChange={(e) => { const d = digs(e.target.value, 2); setDia(d); if (d.length === 2) mesRef.current?.focus(); }} />
              <span className={styles.barra} aria-hidden="true">/</span>
              <input ref={mesRef} inputMode="numeric" value={mes} placeholder={t("perfil.mm")} aria-label={t("perfil.mes")} maxLength={2}
                aria-invalid={edadMal || undefined} className={styles.fechaInput}
                onChange={(e) => { const d = digs(e.target.value, 2); setMes(d); if (d.length === 2) anioRef.current?.focus(); }} />
              <span className={styles.barra} aria-hidden="true">/</span>
              <input ref={anioRef} inputMode="numeric" value={anio} placeholder={t("perfil.aaaa")} aria-label={t("perfil.anio")} maxLength={4}
                aria-invalid={edadMal || undefined} className={`${styles.fechaInput} ${styles.anio}`}
                onChange={(e) => setAnio(digs(e.target.value, 4))} />
            </div>
            <p id="perfil-fecha-err" className={styles.error} aria-live="polite">
              {edadMal && <><AlertCircle aria-hidden="true" />{t("perfil.edad_rango")}</>}
            </p>
            <p id="perfil-fecha-nota" className={styles.nota}>{t("perfil.fecha_nac_nota")}</p>
          </fieldset>
          <RadioCards label={t("perfil.sexo")} columns={2} value={p.sex} onChange={set("sex")} options={[
            { value: "male", label: t("sexo.male") }, { value: "female", label: t("sexo.female") },
          ]} />
          <div className={styles.dos}>
            <NumberField label={t("perfil.altura")} unit="cm" decimal value={String(p.heightCm ?? "")} onChange={set("heightCm")} />
            <NumberField label={t("perfil.peso")} unit="kg" decimal value={String(p.weightKg ?? "")} onChange={set("weightKg")} />
          </div>
        </>
      ),
    },
    {
      titulo: t("perfil.p2.titulo"),
      desc: t("perfil.p2.desc"),
      valido: () => true,
      contenido: (
        <>
          <RadioCards label={t("perfil.act_label")} value={p.activityLevel} onChange={set("activityLevel")} options={[
            { value: "sedentary", label: t("perfil.act.sedentary") },
            { value: "light", label: t("perfil.act.light") },
            { value: "moderate", label: t("perfil.act.moderate") },
            { value: "high", label: t("perfil.act.high") },
            { value: "very_high", label: t("perfil.act.very_high") },
          ]} />
          <div className={styles.dos}>
            <NumberField label={t("perfil.dias")} stepper min={0} max={7} value={String(p.exerciseDaysPerWeek ?? "")} onChange={set("exerciseDaysPerWeek")} placeholder={t("perfil.dias_ph")} />
            <NumberField label={t("perfil.min")} unit="min" value={String(p.exerciseMinutesPerDay ?? "")} onChange={set("exerciseMinutesPerDay")} placeholder={t("perfil.min_ph")} />
          </div>
          <RadioCards variant="chips" label={t("perfil.entrenamiento")} value={p.trainingType} onChange={set("trainingType")} options={[
            { value: "none", label: t("perfil.entren.none") },
            { value: "strength", label: t("perfil.entren.strength") },
            { value: "hypertrophy", label: t("perfil.entren.hypertrophy") },
            { value: "cardio", label: t("perfil.entren.cardio") },
            { value: "running", label: t("perfil.entren.running") },
            { value: "swimming", label: t("perfil.entren.swimming") },
            { value: "crossfit", label: t("perfil.entren.crossfit") },
            { value: "sports", label: t("perfil.entren.sports") },
            { value: "mixed", label: t("perfil.entren.mixed") },
            { value: "other", label: t("perfil.entren.other") },
          ]} />
        </>
      ),
    },
    {
      titulo: t("perfil.p3.titulo"),
      desc: t("perfil.p3.desc"),
      valido: () => true,
      contenido: (
        <>
          <RadioCards label={t("perfil.obj_label")} value={p.goal} onChange={set("goal")} options={[
            { value: "lose_fat", label: t("perfil.obj.lose_fat") },
            { value: "maintain", label: t("perfil.obj.maintain") },
            { value: "gain_muscle", label: t("perfil.obj.gain_muscle") },
            { value: "gain_weight", label: t("perfil.obj.gain_weight") },
            { value: "performance", label: t("perfil.obj.performance") },
            { value: "custom", label: t("perfil.obj.custom") },
          ]} />
          <RadioCards label={t("perfil.ritmo")} value={p.targetSpeed} onChange={set("targetSpeed")} options={[
            { value: "conservative", label: t("perfil.ritmo.conservative") },
            { value: "normal", label: t("perfil.ritmo.normal") },
            { value: "aggressive", label: t("perfil.ritmo.aggressive") },
          ]} />
          <p className={styles.info}><Info aria-hidden="true" />{t("perfil.info_cal")}</p>
        </>
      ),
    },
    {
      titulo: t("perfil.p4.titulo"),
      desc: t("perfil.p4.desc"),
      valido: () => true,
      contenido: (
        <>
          <RadioCards variant="chips" label={t("perfil.dieta_label")} value={p.dietPreference} onChange={set("dietPreference")} options={[
            { value: "none", label: t("dieta.none") },
            { value: "high_protein", label: t("dieta.high_protein") },
            { value: "low_carb", label: t("dieta.low_carb") },
            { value: "vegetarian", label: t("dieta.vegetarian") },
            { value: "vegan", label: t("dieta.vegan") },
            { value: "other", label: t("dieta.other") },
          ]} />
          <TextField label={t("perfil.alergias")} value={p.allergies} onChange={(e) => set("allergies")(e.target.value)}
            placeholder={t("perfil.alergias_ph")} hint={t("perfil.alergias_pista")} />
        </>
      ),
    },
  ];

  const actual = pasos[paso];
  const esUltimo = paso === pasos.length - 1;

  const handleSiguiente = () => {
    if (!actual.valido()) return;
    if (esUltimo) {
      const num = k => Number(p[k]);
      onGuardar({
        birthDate: p.birthDate,
        age: edadDesdeFecha(p.birthDate), sex: p.sex,
        heightCm: num("heightCm"), weightKg: num("weightKg"),
        activityLevel: p.activityLevel,
        exerciseDaysPerWeek: num("exerciseDaysPerWeek"),
        exerciseMinutesPerDay: num("exerciseMinutesPerDay"),
        trainingType: p.trainingType,
        goal: p.goal, targetSpeed: p.targetSpeed,
        dietPreference: p.dietPreference !== "none" ? p.dietPreference : undefined,
        allergies: p.allergies || undefined,
      });
    } else {
      setPaso(s => s + 1);
    }
  };

  const atras = paso > 0 ? () => setPaso(s => s - 1) : onVolver;
  const progreso = Math.round(((paso + 1) / pasos.length) * 100);

  return (
    <div className={styles.pagina}>
      <TopBar title={actual.titulo} subtitle={t("perfil.paso", { n: paso + 1, total: pasos.length })} onBack={atras} actions={<BotonTema />} />
      <div className={styles.progreso} role="progressbar" aria-label={t("perfil.progreso")} aria-valuemin={0} aria-valuemax={pasos.length} aria-valuenow={paso + 1}
        aria-valuetext={t("perfil.paso", { n: paso + 1, total: pasos.length })}>
        <span style={{ transform: `translateX(${progreso - 100}%)` }} />
      </div>
      <div className={`${styles.contenido} nai-entra`} key={paso}>
        <p className={styles.desc}>{actual.desc}</p>
        {actual.contenido}
        <div className={espacioActionBar} />
      </div>
      <ActionBar>
        <Button size="lg" onClick={handleSiguiente} disabled={!actual.valido()}>
          {esUltimo ? t("perfil.calcular") : t("perfil.continuar")}
        </Button>
      </ActionBar>
    </div>
  );
}
