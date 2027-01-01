// Widget «Entreno»: sobre todo el entreno de hoy y la semana.
import { healthDays, sportOfAct, actLabel, actText, reading, weekOf } from './health';
import { sportInfo, workoutText, workoutsOn } from './midia';
import { addDays, weekday } from './planner';
import { liftText, running, strength, weekStreak } from './entreno';
import { MUSCLES, muscleMap, type Muscle } from './musculos';
import type { Doc, HealthAct, Sport, Workout } from './types';

export interface PanelItem { sport: Sport; title: string; kind: string; lines: string[]; done: boolean }
export interface PanelChip { sport: Sport; text: string; done: boolean }
export interface WidgetPanel {
  title: string;
  bb: number | null;
  /** Lo de hoy: lo previsto y lo grabado con el reloj. */
  today: PanelItem[];
  /** El primer entreno sin hacer después de hoy. */
  next: { date: string; text: string } | null;
  /** Lunes a domingo. */
  week: PanelChip[][];
  count: number; min: number; km: number;
  /** Para el widget que va pasando: lo que viene, las últimas 8 semanas, récords y músculos. */
  coming: { date: string; text: string; sport: Sport }[];
  weeks: number[]; streak: number;
  records: { name: string; value: string }[];
  muscles: { name: string; sets: number }[];
  /** A qué hora se leyó el reloj (milisegundos), o 0. */
  at: number;
}

const SHORT: Partial<Record<Sport, string>> = { gym: 'Gym', series: 'Series', carrera: 'Correr', larga: 'Larga', bici: 'Bici', boxeo: 'Box', comba: 'Comba', futbol: 'Fútbol', descanso: 'Desc.', abierto: 'Libre', otro: 'Otro' };
const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')}`;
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
  const coming: WidgetPanel['coming'] = [];
  for (let i = 1; i <= 14 && coming.length < 5; i++) {
    const date = addDays(today, i);
    for (const n of workoutsOn(doc, date).filter((x) => !x.done && x.sport !== 'descanso')) {
      const t = workoutText(n);
      coming.push({ date, sport: n.sport, text: [t.label, t.extra].filter(Boolean).join(' · ') });
    }
  }
  const weeks = Array.from({ length: 8 }, (_, i) => Math.round(weekOf(doc, addDays(monday, -7 * (7 - i))).min));
  const run = running(doc);
  const records = strength(doc).slice(0, 4).map((x) => ({ name: x.name, value: liftText(x.best) }));
  if (run.best5) records.unshift({ name: '5 km', value: clock(run.best5.secs) });
  const map = muscleMap(doc, today);
  const muscles = (Object.keys(MUSCLES) as Muscle[])
    .map((k) => ({ name: MUSCLES[k], sets: Math.round(map.by[k].sets) }))
    .filter((x) => x.sets > 0).sort((a, b) => b.sets - a.sets).slice(0, 6);
  return {
    title: reading(doc, today).title, bb: d?.bb ?? null,
    today: dayItems(doc, today, w.days[weekday(today) - 1].acts),
    next: coming[0] ? { date: coming[0].date, text: coming[0].text } : null,
    coming: coming.slice(0, 5), weeks, streak: weekStreak(doc, today).now, records: records.slice(0, 5), muscles,
    week: w.days.map((day) => dayItems(doc, day.date, day.acts).map((x) => ({ sport: x.sport, text: SHORT[x.sport] ?? sportInfo(x.sport).label, done: x.done }))),
    count: w.count, min: Math.round(w.min), km: Math.round(w.km * 10) / 10, at: d?.at ?? 0,
  };
}
