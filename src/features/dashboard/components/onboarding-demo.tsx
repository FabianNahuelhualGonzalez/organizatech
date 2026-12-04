"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import styles from "@/features/dashboard/components/dashboard.module.css";

/*
 * Demo animada "Así funciona" (usuario nuevo). Sólo presentación: datos de ejemplo fijos,
 * sin librerías de animación ni videos. Los timers se limpian al cambiar de paso, al pausar
 * y al desmontar; se pausa fuera de la vista y con la pestaña oculta.
 */

type SceneValue = string | boolean;
type SceneState = Record<string, SceneValue>;
type ScenePatch = SceneState & { cursor?: string };
type SceneScript = ReadonlyArray<readonly [number, ScenePatch]>;

const STEP_SHORT_LABELS = ["Crea tu ciclo", "Arma tu rutina", "Registra tu sesión", "Tu progreso"] as const;
const STEP_TITLES = [
  "Crea tu ciclo de entrenamiento",
  "Arma tu rutina",
  "Registra tu primera sesión",
  "Así se verá tu progreso",
] as const;
const STEP_CAPTIONS = [
  "Elige tu objetivo, las fechas y los días que vas a entrenar.",
  "Agrega los ejercicios de cada día con sus series y repeticiones. Si no sabes el peso, déjalo en 0 kg.",
  "Elige el día, toca un ejercicio y anota los kg y repeticiones de cada serie.",
  "Con tu primera sesión aparecen tu volumen, tus repeticiones y tu progreso semanal.",
] as const;
const STEP_DURATIONS = [7600, 7600, 8200, 6500] as const;
const WEEK_DAY_LETTERS = ["L", "M", "X", "J", "V", "S", "D"] as const;
const DEMO_EXERCISES = ["Press plano con barra", "Press inclinado con mancuernas", "Press militar"] as const;

function typed(key: string, text: string, startMs: number, speedMs: number): Array<readonly [number, ScenePatch]> {
  return Array.from(text).map((_, index) => [startMs + index * speedMs, { [key]: text.slice(0, index + 1) }] as const);
}

const STEP_SCRIPTS: readonly SceneScript[] = [
  [
    [500, { cursor: "g1" }],
    [1050, { g1: true }],
    [1700, { cursor: "d1" }],
    [2250, { d1: true, end: "07 mar 2027" }],
    [2600, { weeks: true }],
    [3200, { cursor: "w0" }],
    [3750, { w0: true }],
    [3850, { cursor: "w2" }],
    [4400, { w2: true }],
    [4500, { cursor: "w4" }],
    [5050, { w4: true }],
    [5600, { cursor: "btn" }],
    [6150, { press: true }],
  ],
  [
    ...typed("name", "Empuje", 400, 70),
    [1500, { cursor: "add" }],
    [2050, { e0: true }],
    [2400, { cursor: "add" }],
    [2950, { e1: true }],
    [3300, { cursor: "add" }],
    [3850, { e2: true }],
    [5100, { cursor: "btn" }],
    [5650, { press: true }],
    [6000, { press: false, saved: true }],
  ],
  [
    [500, { cursor: "day" }],
    [1300, { cursor: "e0" }],
    [1850, { sel: true }],
    [2200, { sheet: true }],
    [2900, { cursor: "kg" }],
    [3400, { kgOn: true }],
    ...typed("kg", "40", 3400, 140),
    [4100, { cursor: "s1", kgOn: false }],
    [4600, { s1On: true, s1: "8" }],
    [5100, { cursor: "s2", s1On: false }],
    [5600, { s2On: true, s2: "8" }],
    [6100, { cursor: "btn", s2On: false }],
    [6650, { press: true }],
    [7000, { press: false, sheet: false, sel: false, done: true }],
  ],
  [
    [300, { go: true }],
    [2400, { chip: true }],
  ],
];

function finalSceneState(step: number): SceneState {
  const state: SceneState = {};
  for (const [, patch] of STEP_SCRIPTS[step] ?? []) {
    const { cursor: _cursor, ...values } = patch;
    Object.assign(state, values);
  }
  return state;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return reduced;
}

function CountUp({ to, suffix = "", active, instant }: { to: number; suffix?: string; active: boolean; instant: boolean }) {
  const [value, setValue] = useState(instant && active ? to : 0);
  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }
    if (instant) {
      setValue(to);
      return;
    }
    let frame = 0;
    const startedAt = performance.now();
    const duration = 1600;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      setValue(Math.round(to * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, instant, to]);
  return <>{value.toLocaleString("es-CL")}{suffix}</>;
}

export function OnboardingDemo() {
  const reducedMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [step, setStep] = useState(0);
  const [runId, setRunId] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [scene, setScene] = useState<SceneState>({});
  const [cursorKey, setCursorKey] = useState<string | null>(null);
  const [tapCount, setTapCount] = useState(0);
  const [cursorPosition, setCursorPosition] = useState<{ left: number; top: number } | null>(null);

  const isRunning = !reducedMotion && !userPaused && inView && pageVisible;

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry?.isIntersecting ?? true), { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setPageVisible(document.visibilityState !== "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    setCursorKey(null);
    setCursorPosition(null);
    // Sin animación (reduced motion) o en pausa: estado final del paso, sin avance automático.
    if (!isRunning) {
      setScene(finalSceneState(step));
      return;
    }
    setScene({});

    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const [delay, patch] of STEP_SCRIPTS[step] ?? []) {
      timers.push(setTimeout(() => {
        const { cursor, ...values } = patch;
        if (cursor) {
          setCursorKey(cursor);
          timers.push(setTimeout(() => setTapCount((count) => count + 1), 520));
        }
        if (Object.keys(values).length > 0) setScene((current) => ({ ...current, ...values }));
      }, delay));
    }
    timers.push(setTimeout(() => setStep((current) => (current + 1) % STEP_TITLES.length), STEP_DURATIONS[step]));
    return () => timers.forEach(clearTimeout);
  }, [isRunning, reducedMotion, runId, step]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || !cursorKey) return;
    const target = stage.querySelector<HTMLElement>(`[data-k="${cursorKey}"]`);
    if (!target) return;
    const stageRect = stage.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    setCursorPosition({
      left: targetRect.left - stageRect.left + targetRect.width / 2,
      top: targetRect.top - stageRect.top + targetRect.height / 2,
    });
  }, [cursorKey, scene]);

  const goToStep = useCallback((index: number) => {
    setStep(index);
    setRunId((current) => current + 1);
  }, []);

  const togglePause = useCallback(() => {
    setUserPaused((current) => !current);
    setRunId((current) => current + 1);
  }, []);

  const on = (key: string) => scene[key] === true;
  const text = (key: string, fallback: string) => (typeof scene[key] === "string" ? String(scene[key]) : fallback);
  const cls = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(" ");

  return (
    <section ref={rootRef} className={cls(styles.card, styles.demo, !isRunning && styles.demoPaused)} aria-labelledby="dashboard-demo-title">
      <div className={styles.demoTop}>
        <h3 className={styles.demoKicker} id="dashboard-demo-title">Así funciona</h3>
        {reducedMotion ? null : (
          <button
            type="button"
            className={styles.demoPause}
            onClick={togglePause}
            aria-pressed={userPaused}
            aria-label={userPaused ? "Reanudar animación" : "Pausar animación"}
          >
            {userPaused ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z" /></svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
            )}
          </button>
        )}
      </div>
      <div className={styles.demoSteps} role="group" aria-label="Pasos">
        {STEP_SHORT_LABELS.map((label, index) => (
          <button
            type="button"
            key={label}
            className={cls(styles.demoStep, index < step && styles.demoStepPast, index === step && styles.demoStepActive)}
            aria-current={index === step ? "step" : undefined}
            onClick={() => goToStep(index)}
          >
            <span className={styles.demoBar}>
              <i key={`${step}-${runId}`} style={{ animationDuration: `${STEP_DURATIONS[index]}ms` }} />
            </span>
            <span className={styles.demoStepNumber}>{index + 1}</span>
            <span className={styles.demoStepLabel}>{label}</span>
          </button>
        ))}
      </div>
      <p className={styles.demoStepTitle} aria-live="polite">{STEP_TITLES[step]}</p>
      <div className={styles.demoStage} ref={stageRef} aria-hidden="true">
        {step === 0 ? (
          <div className={styles.scene}>
            <div>
              <div className={styles.sceneTitle}>¿Qué buscas en este ciclo?</div>
              <div className={styles.sceneSub}>El objetivo orienta las cargas que te sugerimos</div>
            </div>
            <div className={styles.scenePills}>
              <span className={styles.scenePill}>Fuerza</span>
              <span className={cls(styles.scenePill, on("g1") && styles.on)} data-k="g1">Hipertrofia</span>
              <span className={styles.scenePill}>Resistencia</span>
            </div>
            <div className={styles.sceneDates}>
              <div className={styles.sceneField}><small>INICIO</small><b>07 dic 2026</b></div>
              <div className={cls(styles.sceneField, on("d1") && styles.on)} data-k="d1">
                <small>TÉRMINO</small><b>{text("end", "—")}</b>
                {on("weeks") ? <small className={styles.sceneOk}>13 semanas</small> : null}
              </div>
            </div>
            <div>
              <div className={styles.sceneSub}>Días que vas a entrenar</div>
              <div className={styles.sceneWeek}>
                {WEEK_DAY_LETTERS.map((letter, index) => (
                  <span key={letter} data-k={`w${index}`} className={on(`w${index}`) ? styles.on : undefined}>{letter}</span>
                ))}
              </div>
            </div>
            <div className={cls(styles.sceneButton, on("press") && styles.press)} data-k="btn">Continuar</div>
          </div>
        ) : null}
        {step === 1 ? (
          <div className={styles.scene}>
            <div className={styles.scenePills}>
              <span className={cls(styles.scenePill, styles.on)}>Lun</span>
              <span className={styles.scenePill}>Mié</span>
              <span className={styles.scenePill}>Vie</span>
            </div>
            <div className={cls(styles.sceneField, styles.on)}>
              <small>NOMBRE DE LA RUTINA DE LUNES</small>
              <b className={text("name", "").length < 6 ? styles.typing : undefined}>{text("name", "")}</b>
            </div>
            <div className={styles.sceneSub}>Ejercicios</div>
            {DEMO_EXERCISES.map((name, index) => (
              <div key={name} className={cls(styles.sceneRow, on(`e${index}`) && styles.in)}>
                <span className={styles.sceneRowNumber}>{index + 1}</span>
                <b>{name}</b>
                <span className={styles.sceneRowMeta}>2 × 8 · 0 kg</span>
              </div>
            ))}
            <div className={styles.sceneAdd} data-k="add">+ Agregar ejercicio</div>
            <div className={cls(styles.sceneButton, on("press") && styles.press, on("saved") && styles.ok)} data-k="btn">
              {on("saved") ? "✓ Rutina guardada" : "Guardar rutina"}
            </div>
          </div>
        ) : null}
        {step === 2 ? (
          <div className={styles.scene}>
            <div className={styles.sceneHeaderRow}>
              <div className={styles.sceneTitle}>Entrenamiento de hoy</div>
              <span className={cls(styles.scenePill, styles.on)} data-k="day">Lunes · Empuje</span>
            </div>
            {DEMO_EXERCISES.map((name, index) => (
              <div
                key={name}
                data-k={`e${index}`}
                className={cls(styles.sceneRow, styles.in, index === 0 && on("sel") && styles.selected, index === 0 && on("done") && styles.done)}
              >
                <span className={styles.sceneRowNumber}>{index + 1}</span>
                <b>{name}</b>
                <span className={styles.sceneRowMeta}>{index === 0 && on("done") ? "✓ 40 kg · 8 · 8" : "2 × 8"}</span>
              </div>
            ))}
            <div className={styles.sceneSub}>{on("done") ? "1 de 3 ejercicios registrados" : "0 de 3 ejercicios registrados"}</div>
            <div className={cls(styles.sceneSheet, on("sheet") && styles.in)}>
              <div className={styles.sceneGrab} />
              <div className={styles.sceneTitle}>Press plano con barra <span className={styles.sceneSub}>· objetivo 2 × 8</span></div>
              <div className={styles.sceneInputs}>
                <div className={cls(styles.sceneField, on("kgOn") && styles.on)} data-k="kg"><small>KG</small><b>{text("kg", "0")}</b></div>
                <div className={cls(styles.sceneField, on("s1On") && styles.on)} data-k="s1"><small>SERIE 1</small><b>{text("s1", "–")}</b></div>
                <div className={cls(styles.sceneField, on("s2On") && styles.on)} data-k="s2"><small>SERIE 2</small><b>{text("s2", "–")}</b></div>
              </div>
              <div className={cls(styles.sceneButton, on("press") && styles.press)} data-k="btn">Registrar y cerrar</div>
            </div>
          </div>
        ) : null}
        {step === 3 ? (
          <div className={styles.scene}>
            <div className={styles.sceneKpis}>
              <div><small>VOLUMEN</small><b><CountUp to={12480} suffix=" kg" active={on("go")} instant={reducedMotion} /></b></div>
              <div><small>REPS</small><b><CountUp to={316} active={on("go")} instant={reducedMotion} /></b></div>
              <div><small>EJERCICIOS</small><b><CountUp to={14} active={on("go")} instant={reducedMotion} /></b></div>
            </div>
            <svg viewBox="0 0 300 140" width="100%" className={styles.sceneChart}>
              <defs>
                <linearGradient id="dashboardDemoArea" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#3c7aff" stopOpacity=".4" />
                  <stop offset="1" stopColor="#3c7aff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <g stroke="rgba(255,255,255,.07)">
                <line x1="0" x2="300" y1="30" y2="30" />
                <line x1="0" x2="300" y1="75" y2="75" />
                <line x1="0" x2="300" y1="120" y2="120" />
              </g>
              <polygon className={cls(styles.sceneChartArea, on("go") && styles.go)} points="0,120 0,112 60,98 120,86 180,62 240,48 300,22 300,120" fill="url(#dashboardDemoArea)" />
              <polyline className={cls(styles.sceneChartLine, on("go") && styles.go)} points="0,112 60,98 120,86 180,62 240,48 300,22" fill="none" stroke="#3c7aff" strokeWidth="3" strokeLinejoin="round" />
            </svg>
            <div className={styles.sceneCenter}>
              <span className={cls(styles.chip, styles.chipOk, styles.sceneChip, on("chip") && styles.in)}>↑ 8% vs. semana anterior</span>
            </div>
          </div>
        ) : null}
        {isRunning && cursorPosition ? (
          <span className={styles.demoCursor} style={{ left: cursorPosition.left, top: cursorPosition.top }}>
            <span key={tapCount} className={tapCount > 0 ? styles.demoCursorTap : undefined} />
          </span>
        ) : null}
      </div>
      <p className={styles.demoCaption} aria-live="polite">{STEP_CAPTIONS[step]}</p>
    </section>
  );
}
