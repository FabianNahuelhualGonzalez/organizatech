"use client";

// Pantallas de demostración recreadas a partir del producto, con datos ficticios.
// Estado local por pantalla: no hay red, Supabase, fetch ni almacenamiento.
// Las acciones que en la app guardan o envían datos sólo muestran un aviso dentro del teléfono.

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  DEMO_CLIENTS,
  DEMO_COMPARISON,
  DEMO_COMPARISON_DATES,
  DEMO_DAYS,
  DEMO_EARNINGS,
  DEMO_FICHA,
  DEMO_HISTORY,
  DEMO_REPORTS,
  formatKg,
  type DemoClientStatus,
  type DemoTone,
} from "./demo-data";
import { Chevron, Silhouette } from "./icons";
import { PhoneFrame } from "./phone-frame";
import s from "./landing.module.css";

const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function useDemoToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const show = useCallback((text: string) => {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 1800);
  }, []);
  return [message, show] as const;
}

const toneClass: Record<DemoTone | "ac", string> = { ok: s.chipOk, pe: s.chipPe, mu: s.chipMu, ac: s.chipAc };

function Chip({ tone, children, className }: { tone: DemoTone | "ac"; children: ReactNode; className?: string }) {
  return <span className={cx(s.chip, toneClass[tone], className)}>{children}</span>;
}

function Seg<T extends string | number>({
  items,
  value,
  onChange,
  small,
}: {
  items: readonly (readonly [T, string])[];
  value: T;
  onChange: (next: T) => void;
  small?: boolean;
}) {
  return (
    <div className={cx(s.seg, small && s.segSm)}>
      {items.map(([key, label]) => (
        <button type="button" key={String(key)} aria-pressed={key === value} onClick={() => onChange(key)}>
          {label}
        </button>
      ))}
    </div>
  );
}

function Chev({ up }: { up: boolean }) {
  return (
    <span className={cx(s.chev, up && s.chevUp)}>
      <Chevron />
    </span>
  );
}

function activateOnKey(event: KeyboardEvent, action: () => void) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    action();
  }
}

/* ---------------- Deportista ---------------- */

export function RoutineScreen() {
  const [toast, showToast] = useDemoToast();
  const [day, setDay] = useState(0);
  const [done, setDone] = useState<Record<number, number[]>>({ 0: [0, 1] });
  const current = DEMO_DAYS[day];
  const doneToday = done[day] ?? [];
  const percent = Math.round((doneToday.length / current.exercises.length) * 100);
  const complete = percent === 100;

  const toggle = (index: number) =>
    setDone((prev) => {
      const list = prev[day] ?? [];
      return { ...prev, [day]: list.includes(index) ? list.filter((item) => item !== index) : [...list, index] };
    });

  return (
    <PhoneFrame label="Demostración: tu rutina del día" demoMessage={toast}>
      <div className={s.card}>
        <div className={s.row} style={{ alignItems: "flex-start" }}>
          <div>
            <h4>Entrenamiento de {current.key}</h4>
            <div className={s.t3} style={{ fontSize: 12, marginTop: 2 }}>{current.name}</div>
          </div>
          <button
            type="button"
            className={s.pill}
            aria-label={`Cambiar día, ahora ${current.key}`}
            onClick={() => setDay((value) => (value + 1) % DEMO_DAYS.length)}
          >
            {current.key.slice(0, 3)} <Chevron />
          </button>
        </div>
        <div style={{ marginTop: 10, fontWeight: 700, fontSize: 11 }}>Ejercicios de la rutina</div>
        <div className={s.t3} style={{ margin: "3px 0 8px" }}>Toca un ejercicio para marcarlo</div>
        <table className={cx(s.table, s.tableEx)}>
          <thead>
            <tr><th>Ejercicio</th><th>Ser</th><th>Rep</th><th>Kg</th></tr>
          </thead>
          <tbody>
            {current.exercises.map(([name, sets, reps, kg], index) => {
              const isDone = doneToday.includes(index);
              return (
                <tr
                  key={`${current.key}-${name}`}
                  className={isDone ? s.done : undefined}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isDone}
                  onClick={() => toggle(index)}
                  onKeyDown={(event) => activateOnKey(event, () => toggle(index))}
                >
                  <td><span className={s.ck}>{isDone ? "✓" : ""}</span>{name}</td>
                  <td>{sets}</td>
                  <td>{reps}</td>
                  <td>{formatKg(kg)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className={cx(s.card, s.inner, s.row)}>
        <div>
          <b style={{ fontSize: 10.5 }}>Avance de la sesión</b>
          <div className={s.t3}>{doneToday.length} de {current.exercises.length} ejercicios registrados</div>
        </div>
        <span className={s.big} style={{ color: complete ? "var(--ok)" : "#fff" }}>{percent}%</span>
      </div>
      <div className={s.bar}>
        <i style={{ width: `${percent}%`, background: complete ? "var(--ok)" : "var(--blue)" }} />
      </div>
      <button type="button" className={s.btnPrimary} onClick={() => showToast("En la app, aquí terminas la sesión")}>
        {complete ? "Terminar sesión" : `Faltan ${current.exercises.length - doneToday.length} ejercicios`}
      </button>
    </PhoneFrame>
  );
}

export function RegisterScreen({ label = "Demostración: registro de una serie" }: { label?: string }) {
  const [toast, showToast] = useDemoToast();
  const [view, setView] = useState<"prev" | "com">("prev");
  const [comment, setComment] = useState("Última serie costó, subir 2,5 kg la próxima semana.");
  const commentId = useId();

  return (
    <PhoneFrame label={label} demoMessage={toast}>
      <div style={{ opacity: 0.35 }}>
        <h4>Entrenamiento de Viernes</h4>
        <div className={s.t3}>Piernas</div>
      </div>
      <div className={s.dim} />
      <div className={s.sheet} style={{ gap: 7 }}>
        <div className={s.grab} />
        <div>
          <span className={s.lbl}>EJERCICIO 1 DE 5</span> <Chip tone="ok">✓ REGISTRADO</Chip>
          <h4 style={{ marginTop: 3 }}>Sentadilla libre</h4>
          <div className={s.t3}>Objetivo 2 × 8</div>
        </div>
        <div className={s.kgrow3}>
          <div className={cx(s.card, s.kgbox)}>
            <div className={s.lbl}>KG</div>
            <b style={{ fontSize: 15 }}>42,5</b>
          </div>
          <div className={s.sbox}><span><small>S1</small><b>9</b></span></div>
          <div className={s.sbox}><span><small>S2</small><b>9</b></span></div>
        </div>
        <div className={s.card}>
          <div className={s.row}>
            <span><b style={{ fontSize: 17 }}>18</b> <span className={s.t2}>de 16 reps</span></span>
            <b style={{ color: "var(--ok)" }}>100%</b>
          </div>
          <div className={s.bar} style={{ margin: "6px 0" }}><i style={{ width: "100%", background: "var(--ok)" }} /></div>
          <div className={s.g2} style={{ marginTop: 6 }}>
            <div>
              <div className={s.lbl} style={{ color: "var(--ok)" }}>● PESO</div>
              <b>42,5 de 40 kg</b>
              <div style={{ color: "var(--ok)", fontSize: 8.5 }}>+2,5 kg sobre el último</div>
            </div>
            <div>
              <div className={s.lbl} style={{ color: "var(--ok)" }}>● SERIES</div>
              <b>2 de 2</b>
              <div style={{ color: "var(--ok)", fontSize: 8.5 }}>Todas completadas</div>
            </div>
          </div>
        </div>
        <Seg items={[["prev", "Semana pasada"], ["com", "Comentario"]] as const} value={view} onChange={setView} />
        {view === "prev" ? (
          <div className={cx(s.card, s.inner)}>
            <div className={s.lbl}>SEMANA PASADA · VIE 21 NOV</div>
            <table className={s.table} style={{ marginTop: 4 }}>
              <thead><tr><th>Serie</th><th>Kg</th><th>Reps</th></tr></thead>
              <tbody>
                <tr><td className={s.tight}>1</td><td className={s.tight}>40</td><td className={s.tight}>8</td></tr>
                <tr><td className={s.tight}>2</td><td className={s.tight}>40</td><td className={s.tight}>8</td></tr>
              </tbody>
            </table>
            <div className={s.t3} style={{ marginTop: 6, fontSize: 9 }}>
              Total 16 reps · hoy <span style={{ color: "var(--ok)" }}>+2 reps y +2,5 kg</span>
            </div>
          </div>
        ) : (
          <div className={cx(s.card, s.inner)}>
            <label className={s.lbl} htmlFor={commentId}>COMENTARIO DEL EJERCICIO</label>
            <span className={cx(s.tinybox, s.tinyArea)}>
              <textarea
                id={commentId}
                rows={3}
                maxLength={140}
                placeholder="¿Cómo te sentiste? Molestias, técnica, ajustes…"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
              />
            </span>
            <div className={s.row} style={{ marginTop: 4 }}>
              <span className={s.t3} style={{ fontSize: 8.5 }}>Tu coach lo verá en tu registro</span>
              <span className={s.t3} style={{ fontSize: 8.5 }}>{comment.length}/140</span>
            </div>
          </div>
        )}
        <button
          type="button"
          className={s.btnPrimary}
          style={{ marginTop: "auto" }}
          onClick={() => showToast("En la app, aquí guardas el registro")}
        >
          Registrar y cerrar
        </button>
      </div>
    </PhoneFrame>
  );
}

const COMPARISON_KEYS = Object.keys(DEMO_COMPARISON);

export function ComparisonScreen() {
  const [exercise, setExercise] = useState(COMPARISON_KEYS[0]);
  const [metric, setMetric] = useState<"kg" | "reps">("kg");
  const [point, setPoint] = useState(5);
  const data = DEMO_COMPARISON[exercise][metric];
  const min = Math.floor(Math.min(...data) * 0.9);
  const max = Math.ceil(Math.max(...data) * 1.05);
  const x = (i: number) => 30 + i * 35.6;
  const y = (v: number) => 104 - ((v - min) / (max - min)) * 90;
  const unit = metric === "kg" ? " kg" : " reps";
  const first = data[0];
  const last = data[data.length - 1];
  const diff = last - first;

  return (
    <PhoneFrame label="Demostración: comparación semanal" demoMessage={null}>
      <h4>Compara tus ejercicios</h4>
      <Seg items={[["kg", "KG"], ["reps", "Repeticiones"]] as const} value={metric} onChange={setMetric} />
      <button
        type="button"
        className={s.btnOutline}
        onClick={() => {
          setExercise((current) => COMPARISON_KEYS[(COMPARISON_KEYS.indexOf(current) + 1) % COMPARISON_KEYS.length]);
          setPoint(5);
        }}
      >
        {exercise} <Chevron />
      </button>
      <div className={cx(s.card, s.inner)} style={{ padding: 8 }}>
        <svg viewBox="0 0 220 124" width="100%" role="group" aria-label={`Evolución de ${exercise} en ${metric}`}>
          {[0, 1, 2, 3].map((k) => (
            <line key={k} x1="24" x2="214" y1={14 + k * 30} y2={14 + k * 30} stroke="rgba(255,255,255,.08)" />
          ))}
          <text x="2" y="17" fill="rgba(255,255,255,.45)" fontSize="8" fontFamily="var(--mono)">{max}</text>
          <text x="2" y="107" fill="rgba(255,255,255,.45)" fontSize="8" fontFamily="var(--mono)">{min}</text>
          <polyline fill="none" stroke="#3c7aff" strokeWidth="2.5" points={data.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
          {data.map((v, i) => (
            <g
              key={i}
              className={s.point}
              role="button"
              tabIndex={0}
              aria-label={`Semana ${i + 1}`}
              aria-pressed={i === point}
              onClick={() => setPoint(i)}
              onKeyDown={(event) => activateOnKey(event, () => setPoint(i))}
            >
              <circle cx={x(i)} cy={y(v)} r={i === point ? 5 : 3.2} fill="#3c7aff" stroke="#fff" strokeWidth="1.5" />
              <circle cx={x(i)} cy={y(v)} r="12" fill="transparent" />
            </g>
          ))}
          {data.map((_, i) => (
            <text key={i} x={x(i) - 5} y="121" fill={`rgba(255,255,255,${i === point ? 0.9 : 0.45})`} fontSize="7.5" fontFamily="var(--mono)">
              S{i + 1}
            </text>
          ))}
        </svg>
        <div className={s.tip}>
          S{point + 1} · {DEMO_COMPARISON_DATES[point]} · <b>{formatKg(data[point])}{unit}</b>
        </div>
      </div>
      <div className={s.g2} style={{ textAlign: "center" }}>
        <div>
          <b style={{ fontSize: 10.5 }}>Cómo iniciaste</b>
          <div className={cx(s.big, s.t2)}>{formatKg(first)}{unit}</div>
          <div className={s.t3}>{DEMO_COMPARISON_DATES[0]}</div>
        </div>
        <div style={{ borderLeft: "1px solid var(--app-hair)" }}>
          <b style={{ fontSize: 10.5 }}>Actualmente</b>
          <div className={s.big}>{formatKg(last)}{unit}</div>
          <div className={s.t3}>{DEMO_COMPARISON_DATES[5]}</div>
        </div>
      </div>
      <div style={{ textAlign: "center" }}>
        <div className={s.big} style={{ color: diff >= 0 ? "var(--ok)" : "var(--pending)", fontSize: 22 }}>
          {diff >= 0 ? "+" : ""}{formatKg(diff)}{unit}
        </div>
        <div className={s.t3}>desde tu inicio</div>
      </div>
    </PhoneFrame>
  );
}

export function CycleScreen() {
  const [open, setOpen] = useState(-1);
  return (
    <PhoneFrame label="Demostración: tu ciclo de entrenamiento" demoMessage={null}>
      <div>
        <h4>Mi ciclo</h4>
        <div className={s.t3}>En curso · 36 de 91 días</div>
      </div>
      <div className={s.card}>
        <div className={s.row}>
          <div>
            <div className={s.lbl}>OBJETIVO</div>
            <b style={{ fontSize: 13 }}>Hipertrofia</b>
          </div>
          <Chip tone="ok">ACTIVO</Chip>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 4, margin: "10px 0 8px" }}>
          <div><div className={s.lbl}>INICIO</div><b>03 nov</b></div>
          <div><div className={s.lbl}>TÉRMINO</div><b>02 feb</b></div>
          <div><div className={s.lbl}>RESTAN</div><b>55 días</b></div>
        </div>
        <div className={s.bar}><i style={{ width: "40%", background: "var(--blue)" }} /></div>
        <div className={s.t3} style={{ marginTop: 6 }}>36 de 91 días · 14 sesiones</div>
      </div>
      <div className={s.row}><span className={s.lbl}>DÍAS DEL CICLO · TOCA UNO</span></div>
      <div className={s.card} style={{ padding: 0 }}>
        {DEMO_DAYS.map((day, index) => (
          <div key={day.key}>
            <button
              type="button"
              className={s.dayrow}
              aria-expanded={open === index}
              onClick={() => setOpen((current) => (current === index ? -1 : index))}
            >
              <span className={s.t3} style={{ width: 28 }}>{day.key.slice(0, 3)}</span>
              <span style={{ flex: 1, textAlign: "left" }}>
                <b>{day.name}</b>
                <span className={s.t3} style={{ display: "block" }}>{day.exercises.length} ejercicios</span>
              </span>
              <Chev up={open === index} />
            </button>
            {open === index ? (
              <div className={s.dayx}>
                {day.exercises.map(([name, sets, reps]) => (
                  <div className={s.row} key={name}>
                    <span>{name}</span>
                    <span className={s.t3}>{sets}×{reps}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </PhoneFrame>
  );
}

export function HistoryScreen() {
  const [toast, showToast] = useDemoToast();
  const [selected, setSelected] = useState(0);
  const cycle = DEMO_HISTORY[selected];
  return (
    <PhoneFrame label="Demostración: historial de ciclos" demoMessage={toast}>
      <h4>Historial de ciclos</h4>
      <div className={s.t3}>Toca un ciclo para ver su resumen.</div>
      <div className={s.cyc}>
        {DEMO_HISTORY.map((item, index) => (
          <button type="button" key={item.number} aria-pressed={index === selected} onClick={() => setSelected(index)}>
            <b>Ciclo {item.number}</b>
            <span>{item.weeks} semanas</span>
          </button>
        ))}
      </div>
      <div className={s.t2} style={{ fontWeight: 700 }}>{cycle.range}</div>
      <button
        type="button"
        className={s.btnOutline}
        style={{ borderColor: "rgba(143,178,255,.5)" }}
        onClick={() => showToast("En la app, aquí descargas el PDF")}
      >
        ⤓ Descargar PDF
      </button>
      <div className={s.card}>
        <div className={s.lbl}>VOLUMEN REGISTRADO</div>
        <div className={s.big}>{cycle.volume} kg</div>
      </div>
      <div className={s.card}>
        <div className={s.lbl}>PROGRESO DE VOLUMEN</div>
        <div className={s.big} style={{ color: cycle.diff >= 0 ? "var(--ok)" : "var(--pending)" }}>
          {cycle.diff >= 0 ? "+" : ""}{cycle.diff.toLocaleString("es-CL")} kg
        </div>
        <div className={s.t3}>Entre la primera y la última semana</div>
      </div>
      <div className={s.card}>
        <div className={s.lbl}>EJERCICIOS REGISTRADOS</div>
        <div className={s.big}>{cycle.exercises}</div>
      </div>
    </PhoneFrame>
  );
}

const POSES = ["Frente", "Perfil", "Espalda"] as const;

export function PhotosScreen() {
  const [toast, showToast] = useDemoToast();
  const [tab, setTab] = useState<"forms" | "docs" | "fotos">("fotos");
  const [guide, setGuide] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [shared, setShared] = useState(true);

  const togglePhoto = (index: number) =>
    setSelected((list) => (list.includes(index) ? list.filter((item) => item !== index) : [...list, index]));

  return (
    <PhoneFrame label="Demostración: fotos de progreso privadas" subtitle="Evaluaciones" demoMessage={toast}>
      <Seg items={[["forms", "Formularios"], ["docs", "Documentos"], ["fotos", "Fotos"]] as const} value={tab} onChange={setTab} />
      {tab === "fotos" ? (
        <>
          <button
            type="button"
            className={cx(s.card, s.row)}
            style={{ padding: 9, width: "100%" }}
            aria-expanded={guide}
            onClick={() => setGuide((value) => !value)}
          >
            <span>📷 <b>Cómo tomar tus fotos</b></span>
            <Chev up={guide} />
          </button>
          {guide ? (
            <div className={cx(s.card, s.inner)} style={{ lineHeight: 1.6 }}>
              ① Misma pared y misma luz<br />② Cámara a 2 m, sin zoom<br />③ Siempre frente, perfil y espalda
            </div>
          ) : (
            <div className={s.t3}>🔒 Tus fotos son privadas. Toca las que quieras enviar a tu coach.</div>
          )}
          <div className={s.card}>
            <div className={s.row}>
              <div>
                <b>01/12/2026</b>
                <div style={{ color: "var(--ok)", fontSize: 8.5 }}>3 de 3 poses</div>
              </div>
              <Chip tone={selected.length ? "ac" : "mu"}>
                {selected.length ? `${selected.length} seleccionada${selected.length > 1 ? "s" : ""}` : "Sin enviar"}
              </Chip>
            </div>
            <div className={s.grid3} style={{ marginTop: 8 }}>
              {POSES.map((pose, index) => {
                const order = selected.indexOf(index);
                return (
                  <button
                    type="button"
                    key={pose}
                    className={cx(s.sil, s.silButton, order >= 0 && s.silOn)}
                    aria-pressed={order >= 0}
                    aria-label={pose}
                    onClick={() => togglePhoto(index)}
                  >
                    {order >= 0 ? <span className={s.num}>{order + 1}</span> : null}
                    <Silhouette />
                  </button>
                );
              })}
            </div>
            <div className={cx(s.grid3, s.t2)} style={{ textAlign: "center", marginTop: 4 }}>
              {POSES.map((pose) => <span key={pose}>{pose}</span>)}
            </div>
          </div>
          <button
            type="button"
            className={s.btnPrimary}
            disabled={!selected.length}
            onClick={() => showToast("En la app, aquí envías el reporte a tu coach")}
          >
            {selected.length ? `Continuar (${selected.length})` : "Selecciona fotos"}
          </button>
        </>
      ) : tab === "docs" ? (
        <>
          <div className={s.upl}>↑ Subir documento</div>
          <div className={s.t3} style={{ textAlign: "center" }}>PDF · máx. 25 MB</div>
          <div className={s.card}>
            <div className={s.row} style={{ justifyContent: "flex-start", gap: 8 }}>
              <span className={s.doc}>PDF</span>
              <div>
                <b>Examen de sangre</b>
                <div className={s.t3}>0,4 MB · 01-12-2026</div>
              </div>
            </div>
            <Chip tone={shared ? "ok" : "mu"} className={s.mt8}>{shared ? "Compartido con mi coach" : "Sólo lo ves tú"}</Chip>
            <button type="button" className={cx(s.btnOutline, s.mt8)} onClick={() => setShared((value) => !value)}>
              {shared ? "Dejar de compartir" : "Compartir con mi coach"}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className={cx(s.seg, s.segSm)} aria-hidden="true">
            <span className={s.segActive}>Pendientes (1)</span>
            <span>Completadas (2)</span>
          </div>
          <div className={s.card}>
            <div className={s.row}>
              <b>Anamnesis deportiva</b>
              <Chip tone="pe">Pendiente</Chip>
            </div>
            <div className={s.t3} style={{ marginTop: 4 }}>Coach Mónica Ruiz · Vence 08/12/2026</div>
          </div>
          <div className={cx(s.card, s.inner, s.t2)} style={{ lineHeight: 1.5 }}>
            Guarda un borrador si no alcanzas a terminar. Tu coach recibe un aviso cuando la envías.
          </div>
        </>
      )}
    </PhoneFrame>
  );
}

/* ---------------- Coach ---------------- */

const PANEL_GROUPS = [
  { label: "ACTIVOS", count: 4, color: "var(--ok)", valueColor: "#fff" },
  { label: "ALERTA", count: 1, color: "var(--pending)", valueColor: "var(--pending)" },
  { label: "PEND.", count: 2, color: "#8FB2FF", valueColor: "#fff" },
  { label: "BAJAS", count: 1, color: "var(--app-t2)", valueColor: "var(--app-t3)" },
] as const;

const formatClp = (value: number) => `$${value.toLocaleString("es-CL")}`;

export function CoachPanelScreen() {
  const [month, setMonth] = useState(DEMO_EARNINGS.length - 1);
  const maxValue = Math.max(...DEMO_EARNINGS.map((item) => item.amount));
  const barWidth = 22;
  const slot = 220 / DEMO_EARNINGS.length;
  const selected = DEMO_EARNINGS[month];
  return (
    <PhoneFrame label="Demostración: panel de coach" subtitle="Coaching" demoMessage={null}>
      <div style={{ textAlign: "center" }}>
        <h4>Bienvenida <span style={{ color: "var(--blue)" }}>coach</span><br />Mónica Ruiz</h4>
        <div className={s.t3} style={{ marginTop: 3 }}>martes, 8 de diciembre</div>
      </div>
      <div className={s.card} style={{ padding: 0 }}>
        <div style={{ padding: 10 }}>
          <span className={s.lbl}>COBRADO ESTE MES</span>
          <div className={s.big} style={{ fontSize: 21, marginTop: 4 }}>$135.000 CLP</div>
        </div>
        <div className={s.g2} style={{ borderTop: "1px solid var(--app-hair)", gap: 0 }}>
          <div style={{ padding: 9, borderRight: "1px solid var(--app-hair)" }}>
            <div className={s.lbl}>POR COBRAR</div>
            <b style={{ color: "var(--pending)", fontSize: 12 }}>$45.000</b>
          </div>
          <div style={{ padding: 9 }}>
            <div className={s.lbl}>RENOVACIONES</div>
            <b style={{ color: "var(--pending)", fontSize: 12 }}>$90.000</b>
          </div>
        </div>
      </div>
      <div className={s.groups}>
        {PANEL_GROUPS.map((item) => (
          <div className={cx(s.card, s.groupTile)} key={item.label}>
            <span className={s.lbl} style={{ color: item.color }}>{item.label}</span>
            <b style={{ color: item.valueColor }}>{item.count}</b>
          </div>
        ))}
      </div>
      <div className={cx(s.card, s.inner)} style={{ padding: 8 }}>
        <div className={s.row}>
          <span className={s.lbl}>GANANCIAS MES A MES · TOCA UN MES</span>
        </div>
        <svg viewBox="0 0 220 92" width="100%" role="group" aria-label="Ganancias mes a mes" style={{ marginTop: 6 }}>
          <line x1="0" x2="220" y1="76" y2="76" stroke="rgba(255,255,255,.1)" />
          {DEMO_EARNINGS.map((item, index) => {
            const height = Math.max(4, (item.amount / maxValue) * 64);
            const x = index * slot + (slot - barWidth) / 2;
            const active = index === month;
            return (
              <g
                key={item.month}
                className={s.point}
                role="button"
                tabIndex={0}
                aria-label={`${item.month}: ${formatClp(item.amount)}`}
                aria-pressed={active}
                onClick={() => setMonth(index)}
                onKeyDown={(event) => activateOnKey(event, () => setMonth(index))}
              >
                <rect x={index * slot} y="0" width={slot} height="92" fill="transparent" />
                <rect x={x} y={76 - height} width={barWidth} height={height} rx="4" fill={active ? "#3c7aff" : "rgba(60,122,255,.35)"} />
                <text x={x + barWidth / 2} y="88" textAnchor="middle" fontSize="7.5" fontFamily="var(--mono)" fill={`rgba(255,255,255,${active ? 0.9 : 0.45})`}>
                  {item.month}
                </text>
              </g>
            );
          })}
        </svg>
        <div className={s.tip}>
          {selected.month} · <b>{formatClp(selected.amount)}</b>{selected.current ? " · en curso" : ""}
        </div>
      </div>
    </PhoneFrame>
  );
}

const CLIENT_FILTERS: readonly (readonly [DemoClientStatus, string])[] = [["act", "Activos"], ["pen", "Pendientes"], ["baj", "Bajas"]];

export function ClientsScreen() {
  const [toast, showToast] = useDemoToast();
  const [filter, setFilter] = useState<DemoClientStatus>("act");
  const [query, setQuery] = useState("");
  const searchId = useId();
  const visible = DEMO_CLIENTS.filter(
    (client) => client.status === filter && client.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <PhoneFrame label="Demostración: tus alumnos" subtitle="Coaching" demoMessage={toast}>
      <div className={s.row}>
        <h4>Tus clientes</h4>
        <button
          type="button"
          className={cx(s.btnPrimary, s.btnInline)}
          onClick={() => showToast("En la app, aquí agregas un alumno")}
        >
          + Agregar
        </button>
      </div>
      <label className={s.search} htmlFor={searchId}>
        <span className={s.sr}>Buscar alumno</span>
        <span aria-hidden="true">⌕</span>
        <input
          id={searchId}
          type="search"
          placeholder="Escribe un nombre…"
          value={query}
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div className={s.chips}>
        {CLIENT_FILTERS.map(([key, label]) => (
          <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {label} {DEMO_CLIENTS.filter((client) => client.status === key).length}
          </button>
        ))}
      </div>
      <div className={s.stack}>
        {visible.length ? (
          visible.map((client) => (
            <div className={cx(s.card, s.row)} style={{ gap: 8 }} key={client.name}>
              <span className={s.av}>{client.initials}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className={s.row}>
                  <b className={s.ell}>{client.name}</b>
                  {client.status === "act" ? (
                    <Chip tone="ok">ACTIVO</Chip>
                  ) : client.status === "pen" ? (
                    <Chip tone="pe">PENDIENTE</Chip>
                  ) : (
                    <Chip tone="mu">BAJA</Chip>
                  )}
                </div>
                <div style={{ marginTop: 3, fontSize: 9 }}>
                  {client.status === "act" ? "$45.000/mes · " : ""}
                  <Chip tone={client.tone}>{client.payment}</Chip>
                </div>
                <div className={s.t3} style={{ fontSize: 8.5, marginTop: 2 }}>{client.date}</div>
              </div>
            </div>
          ))
        ) : (
          <div className={cx(s.card, s.inner, s.t3)} style={{ textAlign: "center" }}>Sin resultados</div>
        )}
      </div>
    </PhoneFrame>
  );
}

export function StudentRecordScreen() {
  const [cycle, setCycle] = useState<4 | 3 | 2>(4);
  const [tab, setTab] = useState<"last" | "ses" | "plan">("last");
  const [open, setOpen] = useState(0);
  const record = DEMO_FICHA[cycle];

  return (
    <PhoneFrame label="Demostración: ficha del alumno" subtitle="Coaching" demoMessage={null}>
      <div className={s.row} style={{ justifyContent: "flex-start", gap: 8 }}>
        <span className={s.av} style={{ width: 34, height: 34, fontSize: 11 }}>CS</span>
        <div>
          <h4 style={{ fontSize: 13 }}>Camila Soto</h4>
          <Chip tone="ok">Activo</Chip>
        </div>
      </div>
      <div className={s.cyc}>
        {([4, 3, 2] as const).map((number) => (
          <button
            type="button"
            key={number}
            aria-pressed={cycle === number}
            onClick={() => {
              setCycle(number);
              setOpen(0);
            }}
          >
            <b>Ciclo {number}</b>
            <span style={{ color: DEMO_FICHA[number].color }}>{DEMO_FICHA[number].label}</span>
          </button>
        ))}
      </div>
      <Seg items={[["last", "Último registro"], ["ses", "Sesiones"], ["plan", "Plan"]] as const} value={tab} onChange={setTab} />
      {tab === "last"
        ? record.days.map((day, index) => (
            <div className={cx(s.card, s.inner)} style={{ padding: 0 }} key={`${cycle}-${day.name}`}>
              <button
                type="button"
                className={s.dayrow}
                aria-expanded={open === index}
                onClick={() => setOpen((current) => (current === index ? -1 : index))}
              >
                <b style={{ flex: 1, textAlign: "left", fontSize: 11 }}>{day.name}</b>
                <span className={s.t3}>{day.weekday}</span>
                <Chev up={open === index} />
              </button>
              {open === index ? (
                <div style={{ padding: "0 10px 10px" }}>
                  <div style={{ fontWeight: 700 }}>{day.exercise}</div>
                  <div className={s.t3} style={{ fontSize: 8.5 }}>Último registro · {day.date}</div>
                  <table className={s.table} style={{ marginTop: 4 }}>
                    <thead><tr><th>Serie</th><th>Plan</th><th>Último</th></tr></thead>
                    <tbody>
                      {day.sets.map(([repsPlan, kgPlan, repsLast, kgLast], setIndex) => (
                        <tr key={setIndex}>
                          <td>{setIndex + 1}</td>
                          <td className={s.t3}>{repsPlan} × {kgPlan}</td>
                          <td><b>{repsLast} × {formatKg(kgLast)}</b></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className={s.t3} style={{ marginTop: 5, fontSize: 9 }}>
                    Partió con {day.from} kg → cerró con {day.to} kg <span style={{ color: "var(--ok)" }}>▲</span>
                  </div>
                </div>
              ) : null}
            </div>
          ))
        : tab === "ses"
          ? record.sessions.map(([date, dayName, tone, status]) => (
              <div className={cx(s.card, s.inner, s.row)} key={`${cycle}-${date}`}>
                <div>
                  <b>{date}</b>
                  <div className={s.t3}>{dayName}</div>
                </div>
                <Chip tone={tone}>{status}</Chip>
              </div>
            ))
          : (
            <>
              <div className={cx(s.card, s.inner)}>
                <b>Piernas · Viernes</b>
                <table className={s.table} style={{ marginTop: 4 }}>
                  <thead><tr><th>Ejercicio</th><th>Plan</th></tr></thead>
                  <tbody>
                    <tr><td>Sentadilla libre</td><td>3 × 12 · 0 kg</td></tr>
                    <tr><td>Peso muerto rumano</td><td>3 × 8 · 0 kg</td></tr>
                    <tr><td>Hip thrust</td><td>3 × 10 · 0 kg</td></tr>
                  </tbody>
                </table>
              </div>
              <div className={s.t3}>El plan parte en 0 kg: el peso real aparece en &quot;Último registro&quot;.</div>
            </>
          )}
    </PhoneFrame>
  );
}

const EVALUATION_ROWS = [
  ["Camila Soto", "Completada", "ok", "Masa muscular"],
  ["Tomás Pérez", "Completada", "ok", "Bajar grasa"],
  ["Valentina Ríos", "Pendiente", "pe", ""],
] as const;

export function EvaluationsScreen() {
  const [sensitive, setSensitive] = useState(true);
  const [reminded, setReminded] = useState(false);
  const [open, setOpen] = useState(-1);
  return (
    <PhoneFrame label="Demostración: evaluaciones enviadas" subtitle="Coaching" demoMessage={null}>
      <h4>Evaluaciones enviadas</h4>
      <div className={s.card}>
        <b style={{ fontSize: 11 }}>Anamnesis deportiva</b>
        <div className={s.t3} style={{ marginTop: 3 }}>Enviada 01/12 · Vence 08/12</div>
        <div className={s.t2} style={{ marginTop: 5, fontSize: 9 }}>Enviados 3 · Pendientes 1 · Respondidos 2</div>
        <button
          type="button"
          className={cx(s.btnOutline, s.mt8, reminded && s.btnDone)}
          disabled={reminded}
          onClick={() => setReminded(true)}
        >
          {reminded ? "✓ Recordatorio enviado (demo)" : "Recordar pendientes"}
        </button>
        {EVALUATION_ROWS.map(([name, status, tone, goal], index) => (
          <div key={name}>
            <button
              type="button"
              className={cx(s.card, s.inner, s.row)}
              style={{ marginTop: 6, width: "100%" }}
              aria-expanded={open === index}
              onClick={() => setOpen((current) => (current === index ? -1 : index))}
            >
              <b>{name}</b>
              <Chip tone={tone}>{status}</Chip>
            </button>
            {open === index ? (
              <div className={s.t2} style={{ padding: "6px 4px 0", fontSize: 9 }}>
                {goal ? <>Objetivo: <b style={{ color: "#fff" }}>{goal}</b></> : "Aún no responde."}
              </div>
            ) : null}
          </div>
        ))}
      </div>
      <label className={cx(s.card, s.chk)}>
        <input type="checkbox" checked={sensitive} onChange={(event) => setSensitive(event.target.checked)} />
        <span className={s.box} aria-hidden="true">{sensitive ? "✓" : ""}</span>
        <span>
          <b style={{ fontSize: 9.5 }}>Solicita datos sensibles</b>
          <span className={s.t3} style={{ display: "block", fontSize: 8.5, marginTop: 2 }}>
            {sensitive ? "El alumno deberá aceptar antes de responder." : "Sin preguntas de salud o alimentación."}
          </span>
        </span>
      </label>
    </PhoneFrame>
  );
}

export function ReportsScreen() {
  const [filter, setFilter] = useState<"pen" | "rev" | "all">("pen");
  const [open, setOpen] = useState(-1);
  const pending = DEMO_REPORTS.filter((report) => report.status === "pen").length;
  const visible = DEMO_REPORTS.map((report, index) => ({ ...report, index })).filter(
    (report) => filter === "all" || report.status === filter,
  );

  return (
    <PhoneFrame label="Demostración: reportes de alumnos" subtitle="Coaching" demoMessage={null}>
      <h4>Reportes de alumnos</h4>
      <div className={s.t3}>Fotos, documentos y evaluaciones.</div>
      <Seg
        items={[["pen", `Pendientes ${pending}`], ["rev", "Revisados"], ["all", "Todos"]] as const}
        value={filter}
        onChange={(next) => {
          setFilter(next);
          setOpen(-1);
        }}
      />
      {visible.map((report) => (
        <div key={report.index} className={s.stack}>
          <button
            type="button"
            className={cx(s.card, s.row, s.rep, report.status === "pen" && s.unread)}
            aria-expanded={open === report.index}
            onClick={() => setOpen((current) => (current === report.index ? -1 : report.index))}
          >
            <span className={s.av}>{report.initials}</span>
            <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
              <span className={s.row}>
                <b>{report.name}</b>
                <span className={s.t3} style={{ fontSize: 8.5 }}>{report.date}</span>
              </span>
              <span className={s.t3} style={{ display: "block", fontSize: 9, marginTop: 2 }}>{report.title}</span>
              <Chip tone={report.status === "pen" ? "pe" : "mu"} className={s.mt4}>
                {report.status === "pen" ? "Pendiente" : "Revisado"}
              </Chip>
            </span>
          </button>
          {open === report.index ? (
            <div className={cx(s.card, s.inner)}>
              {report.photos ? (
                <div className={s.grid3}>
                  {Array.from({ length: report.photos }, (_, i) => (
                    <span className={s.sil} key={i}><Silhouette /></span>
                  ))}
                </div>
              ) : (
                <div className={s.t2}>Vista previa disponible en la app.</div>
              )}
            </div>
          ) : null}
        </div>
      ))}
    </PhoneFrame>
  );
}

const FREQUENCIES = ["Mensual", "Trimestral", "Semestral"] as const;

export function AddClientScreen() {
  const [toast, showToast] = useDemoToast();
  const [mail, setMail] = useState("");
  const [amount, setAmount] = useState("45000");
  const [frequency, setFrequency] = useState<string>(FREQUENCIES[0]);
  const baseId = useId();
  const valid = EMAIL_PATTERN.test(mail) && Number(amount) > 0;

  return (
    <PhoneFrame label="Demostración: agregar un alumno" subtitle="Coaching" demoMessage={toast}>
      <div style={{ opacity: 0.35 }}><h4>Tus clientes</h4></div>
      <div className={s.dim} />
      <div className={s.sheet}>
        <div className={s.grab} />
        <span className={s.lbl} style={{ color: "#8FB2FF" }}>PASO 1 DE 2</span>
        <h4>Agregar un nuevo cliente</h4>
        <label className={s.fld} htmlFor={`${baseId}-mail`}>
          <span className={s.lbl}>CORREO DEL ALUMNO</span>
          <span className={s.tinybox}>
            <span aria-hidden="true">✉</span>
            <input
              id={`${baseId}-mail`}
              type="email"
              placeholder="nombre@correo.com"
              value={mail}
              autoComplete="off"
              onChange={(event) => setMail(event.target.value)}
            />
          </span>
        </label>
        <label className={s.fld} htmlFor={`${baseId}-amount`}>
          <span className={s.lbl}>MONTO DE ASESORÍA (CLP)</span>
          <span className={s.tinybox}>
            <span aria-hidden="true">$</span>
            <input
              id={`${baseId}-amount`}
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </span>
        </label>
        <label className={s.fld} htmlFor={`${baseId}-freq`}>
          <span className={s.lbl}>FRECUENCIA DE COBRO</span>
          <span className={s.tinybox}>
            <select id={`${baseId}-freq`} value={frequency} onChange={(event) => setFrequency(event.target.value)}>
              {FREQUENCIES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </span>
        </label>
        <div className={cx(s.card, s.infoCard)}>
          <div className={s.lbl} style={{ color: "#8FB2FF" }}>QUÉ VA A PASAR</div>
          1 · Se registra la solicitud<br />2 · El código vence a los 7 días<br />3 · Se activa cuando el alumno acepta
        </div>
        <button
          type="button"
          className={s.btnPrimary}
          style={{ marginTop: "auto" }}
          disabled={!valid}
          onClick={() => showToast(`Demo: en la app se envía el código a ${mail}`)}
        >
          {valid ? "Registrar solicitud" : "Escribe un correo válido"}
        </button>
      </div>
    </PhoneFrame>
  );
}
