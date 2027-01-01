// Widget «Entreno»: sobre todo el entreno de hoy y la semana.
import { healthDays, hm, sportOfAct, actLabel, actText, reading, usual, weekOf } from './health';
import { sportInfo, workoutText, workoutsOn } from './midia';
import { addDays, weekday } from './planner';
import type { Doc, HealthAct, Sport, Workout } from './types';

export interface PanelItem { sport: Sport; title: string; kind: string; lines: string[]; done: boolean }
export interface PanelChip { sport: Sport; text: string; done: boolean }
export interface WidgetPanel {
  title: string;
  bb: number | null;
  sleep: string; hrv: number | null; rhr: number | null;
  /** Si cada dato está dentro de lo tuyo; null si no se sabe. */
  sleepOk: boolean | null; hrvOk: boolean | null; rhrOk: boolean | null;
  /** Lo de hoy: lo previsto y lo grabado con el reloj. */
  today: PanelItem[];
  /** El primer entreno sin hacer después de hoy. */
  next: { date: string; text: string } | null;
  /** Lunes a domingo. */
  week: PanelChip[][];
  count: number; min: number; km: number;
  /** A qué hora se leyó el reloj (milisegundos), o 0. */
  at: number;
}

const SHORT: Partial<Record<Sport, string>> = { gym: 'Gym', series: 'Series', carrera: 'Correr', larga: 'Larga', bici: 'Bici', boxeo: 'Box', comba: 'Comba', futbol: 'Fútbol', descanso: 'Desc.', abierto: 'Libre', otro: 'Otro' };
const family = (s: Sport) => (s === 'series' || s === 'larga' ? 'carrera' : s);

const planned = (w: Workout, done: boolean): PanelItem => {
  const t = workoutText(w);
  return {
    sport: w.sport, title: t.extra || t.label, kind: t.extra ? t.label : '',
    lines: (w.detail ?? '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 5), done,
  };
};

/** Lo de un día: cada entreno previsto (hecho si lo dice el reloj) y lo que se grabó sin estar previsto. */
function dayItems(doc: Doc, date: string, acts: HealthAct[]): PanelItem[] {
  const left = [...acts];
  const items = workoutsOn(doc, date).map((w) => {
    const i = left.findIndex((a) => family(sportOfAct(a.type)) === family(w.sport));
    const used = i < 0 ? false : !!left.splice(i, 1);
    return planned(w, !!w.done || used);
  });
  for (const a of left) items.push({ sport: sportOfAct(a.type), title: actLabel(a), kind: '', lines: [actText(a)], done: true });
  // Si se entrenó en un día de descanso, manda lo hecho.
  const real = items.filter((x) => x.sport !== 'descanso');
  return real.length ? real : items;
}

export function panelData(doc: Doc, today: string): WidgetPanel {
  const days = healthDays(doc), d = days.find((x) => x.date === today);
  const monday = addDays(today, 1 - weekday(today)), w = weekOf(doc, monday);
  const base = usual(days, 'rhr', today);
  let next: WidgetPanel['next'] = null;
  for (let i = 1; i <= 14 && !next; i++) {
    const date = addDays(today, i);
    const n = workoutsOn(doc, date).find((x) => !x.done && x.sport !== 'descanso');
    if (n) { const t = workoutText(n); next = { date, text: [t.label, t.extra].filter(Boolean).join(' · ') }; }
  }
  return {
    title: reading(doc, today).title, bb: d?.bb ?? null,
    sleep: d?.sleep ? hm(d.sleep) : '', hrv: d?.hrv ?? null, rhr: d?.rhr ?? null,
    sleepOk: d?.sleep ? !(d.sleep < 390 || (d.score !== undefined && d.score < 60)) : null,
    hrvOk: d?.hrv && d.hrvLow ? d.hrv >= d.hrvLow : null,
    rhrOk: d?.rhr && base ? d.rhr < base + 4 : null,
    today: dayItems(doc, today, w.days[weekday(today) - 1].acts),
    next,
    week: w.days.map((day) => dayItems(doc, day.date, day.acts).map((x) => ({ sport: x.sport, text: SHORT[x.sport] ?? sportInfo(x.sport).label, done: x.done }))),
    count: w.count, min: Math.round(w.min), km: Math.round(w.km * 10) / 10, at: d?.at ?? 0,
  };
}
