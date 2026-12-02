// Datos ficticios para las pantallas de demostración de la landing.
// No provienen del backend ni de cuentas reales.

export type DemoExercise = readonly [name: string, sets: number, reps: number, kg: number];

export type DemoDay = {
  key: string;
  name: string;
  exercises: readonly DemoExercise[];
};

export const DEMO_DAYS: readonly DemoDay[] = [
  {
    key: "Lunes",
    name: "Empuje",
    exercises: [
      ["Press plano con barra", 2, 8, 40],
      ["Press inclinado manc.", 2, 8, 18],
      ["Press militar", 2, 8, 25],
      ["Elevaciones laterales", 2, 12, 8],
      ["Extensión de tríceps", 2, 12, 22.5],
    ],
  },
  {
    key: "Miércoles",
    name: "Jalón",
    exercises: [
      ["Jalón al pecho", 3, 10, 45],
      ["Remo con barra", 3, 8, 40],
      ["Face pull", 2, 15, 15],
      ["Curl con barra", 2, 10, 20],
    ],
  },
  {
    key: "Viernes",
    name: "Piernas",
    exercises: [
      ["Sentadilla libre", 3, 12, 100],
      ["Peso muerto rumano", 3, 8, 70],
      ["Hip thrust", 3, 10, 90],
      ["Prensa", 2, 12, 140],
      ["Gemelos", 3, 15, 60],
    ],
  },
];

export const DEMO_COMPARISON: Readonly<Record<string, { kg: readonly number[]; reps: readonly number[] }>> = {
  "Press plano con barra": { kg: [40, 40, 42.5, 42.5, 44, 47.5], reps: [16, 16, 17, 18, 18, 18] },
  "Sentadilla libre": { kg: [80, 85, 90, 90, 95, 100], reps: [33, 33, 34, 34, 33, 33] },
  "Jalón al pecho": { kg: [40, 42.5, 42.5, 45, 45, 47.5], reps: [30, 30, 31, 30, 32, 32] },
};

export const DEMO_COMPARISON_DATES = ["03-nov", "10-nov", "17-nov", "24-nov", "01-dic", "08-dic"] as const;

export const DEMO_HISTORY = [
  { number: 3, weeks: 12, range: "04-ago-2026 → 26-oct-2026", volume: "184.320", diff: 12480, exercises: 14 },
  { number: 2, weeks: 8, range: "02-jun-2026 → 27-jul-2026", volume: "96.840", diff: 6210, exercises: 11 },
  { number: 1, weeks: 6, range: "14-abr-2026 → 25-may-2026", volume: "41.205", diff: -1980, exercises: 8 },
] as const;

export type DemoClientStatus = "act" | "pen" | "baj";
export type DemoTone = "ok" | "pe" | "mu";

export const DEMO_CLIENTS: readonly {
  initials: string;
  name: string;
  status: DemoClientStatus;
  payment: string;
  tone: DemoTone;
  date: string;
}[] = [
  { initials: "CS", name: "Camila Soto", status: "act", payment: "PAGADO", tone: "ok", date: "28 dic" },
  { initials: "TP", name: "Tomás Pérez", status: "act", payment: "POR COBRAR", tone: "pe", date: "10 dic" },
  { initials: "VR", name: "Valentina Ríos", status: "act", payment: "PAGADO", tone: "ok", date: "15 dic" },
  { initials: "DH", name: "Diego Herrera", status: "act", payment: "PAGADO", tone: "ok", date: "02 ene" },
  { initials: "✉", name: "matias.r@correo.com", status: "pen", payment: "CÓDIGO VIGENTE", tone: "pe", date: "vence 11 dic" },
  { initials: "✉", name: "fernanda.l@correo.com", status: "pen", payment: "CÓDIGO VENCIDO", tone: "pe", date: "venció 30 nov" },
  { initials: "JM", name: "Josefa Muñoz", status: "baj", payment: "SIN COBRO", tone: "mu", date: "baja 15 nov" },
];

type FichaDay = {
  name: string;
  weekday: string;
  exercise: string;
  date: string;
  // [repsPlan, kgPlan, repsLast, kgLast]
  sets: readonly (readonly [number, number, number, number])[];
  from: string;
  to: string;
};

type FichaCycle = {
  label: string;
  color: string;
  days: readonly FichaDay[];
  sessions: readonly (readonly [date: string, day: string, tone: DemoTone, status: string])[];
};

export const DEMO_FICHA: Readonly<Record<4 | 3 | 2, FichaCycle>> = {
  4: {
    label: "Vigente",
    color: "#8FB2FF",
    days: [
      { name: "Piernas", weekday: "Viernes", exercise: "Sentadilla libre", date: "vie 27-11", sets: [[12, 0, 12, 100], [12, 0, 11, 100], [12, 0, 10, 100]], from: "80", to: "100" },
      { name: "Empuje", weekday: "Lunes", exercise: "Press plano con barra", date: "lun 30-11", sets: [[8, 0, 9, 47.5], [8, 0, 8, 47.5]], from: "40", to: "47,5" },
    ],
    sessions: [["vie 27-11", "Piernas", "ok", "Completa"], ["mié 25-11", "Jalón", "ok", "Completa"], ["lun 23-11", "Empuje", "pe", "Parcial"]],
  },
  3: {
    label: "92%",
    color: "var(--ok)",
    days: [
      { name: "Piernas", weekday: "Viernes", exercise: "Sentadilla libre", date: "vie 30-10", sets: [[12, 0, 12, 80], [12, 0, 11, 80], [12, 0, 10, 80]], from: "60", to: "80" },
      { name: "Empuje", weekday: "Lunes", exercise: "Press plano con barra", date: "lun 26-10", sets: [[8, 0, 8, 40], [8, 0, 7, 40]], from: "32,5", to: "40" },
    ],
    sessions: [["vie 30-10", "Piernas", "ok", "Completa"], ["mié 28-10", "Jalón", "ok", "Completa"], ["lun 26-10", "Empuje", "ok", "Completa"]],
  },
  2: {
    label: "74%",
    color: "var(--pending)",
    days: [
      { name: "Piernas", weekday: "Viernes", exercise: "Sentadilla libre", date: "vie 24-07", sets: [[10, 0, 10, 60], [10, 0, 9, 60]], from: "40", to: "60" },
      { name: "Empuje", weekday: "Lunes", exercise: "Press plano con barra", date: "lun 20-07", sets: [[8, 0, 8, 32.5], [8, 0, 6, 32.5]], from: "25", to: "32,5" },
    ],
    sessions: [["vie 24-07", "Piernas", "ok", "Completa"], ["lun 20-07", "Empuje", "pe", "Parcial"], ["vie 17-07", "Piernas", "pe", "Parcial"]],
  },
};

export const DEMO_REPORTS: readonly {
  initials: string;
  name: string;
  title: string;
  date: string;
  status: "pen" | "rev";
  photos?: number;
}[] = [
  { initials: "CS", name: "Camila Soto", title: "Fotos de progreso · 3 fotos", date: "hoy 08:12", status: "pen", photos: 3 },
  { initials: "CS", name: "Camila Soto", title: "Documento médico · 1 archivo", date: "hoy 07:40", status: "pen" },
  { initials: "TP", name: "Tomás Pérez", title: "Anamnesis deportiva · Respondida", date: "hace 3 días", status: "rev" },
  { initials: "VR", name: "Valentina Ríos", title: "Fotos de progreso · 2 fotos", date: "hace 5 días", status: "rev", photos: 2 },
];

// Ganancias del coach de ejemplo (CLP). Diciembre está en curso.
export const DEMO_EARNINGS: readonly { month: string; amount: number; current?: boolean }[] = [
  { month: "Jul", amount: 90000 },
  { month: "Ago", amount: 135000 },
  { month: "Sep", amount: 180000 },
  { month: "Oct", amount: 180000 },
  { month: "Nov", amount: 225000 },
  { month: "Dic", amount: 135000, current: true },
];

export function formatKg(value: number) {
  return (Math.round(value * 2) / 2).toLocaleString("es-CL");
}
