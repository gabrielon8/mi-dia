// Widget «Entreno»: sobre todo el entreno de hoy y la semana.
import { dec, healthDays, hm, sportOfAct, actLabel, actText, reading, weekOf } from './health';
import { sportInfo, workoutText, workoutsOn } from './midia';
import { addDays, weekday } from './planner';
import { countdown } from './vida';
import { live } from './grading';
import { liftText, parseLift, running, strength, weekStreak } from './entreno';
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
  /** Para el widget que va pasando: récords y músculos. */
  streak: number;
  records: { name: string; value: string }[];
  muscles: { name: string; sets: number }[];
  /** Kilos movidos en el gym (kilos × repeticiones apuntadas), de hace 7 semanas a esta. */
  volume: number[];
  /** Minutos por deporte en los últimos 90 días. */
  sports: { name: string; sport: Sport; min: number }[];
  /** Objetivo de 5 km (segundos, 0 si no hay), mejor marca y las últimas carreras con su ritmo (s/km). */
  race: { goal: number; best: number; runs: { date: string; pace: number }[] };
  /** El último entreno grabado con el reloj. */
  last: { date: string; title: string; values: [string, string][] } | null;
  /** Calendario del mes: días antes del 1 (empezando en lunes) y cada día con su entreno. */
  month: { of: string; skip: number; days: ({ sport: Sport; done: boolean } | null)[] };
  countdown: { title: string; date: string } | null;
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
  let next: WidgetPanel['next'] = null;
  for (let i = 1; i <= 14 && !next; i++) {
    const date = addDays(today, i);
    const n = workoutsOn(doc, date).find((x) => !x.done && x.sport !== 'descanso');
    if (n) { const t = workoutText(n); next = { date, text: [t.label, t.extra].filter(Boolean).join(' · ') }; }
  }
  const run = running(doc);
  const records = strength(doc).slice(0, 4).map((x) => ({ name: x.name, value: liftText(x.best) }));
  const runs = days.flatMap((x) => (x.acts ?? []).filter((a) => sportOfAct(a.type) === 'carrera' && (a.km ?? 0) >= 1 && a.min >= 8)
    .map((a) => ({ date: x.date, pace: Math.round((a.min * 60) / a.km!) }))).filter((x) => x.date <= today).slice(-12);
  const race = { goal: run.goal ?? 0, best: run.best5?.secs ?? 0, runs };
  const map = muscleMap(doc, today);
  const muscles = (Object.keys(MUSCLES) as Muscle[])
    .map((k) => ({ name: MUSCLES[k], sets: Math.round(map.by[k].sets) }))
    .filter((x) => x.sets > 0).sort((a, b) => b.sets - a.sets);
  const volume = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const r of live(doc.settings as any) as any[]) {
    if (!r.id.startsWith('peso_') || !r.text || r.date > today) continue;
    const back = Math.floor((Date.parse(monday) - Date.parse(addDays(r.date, 1 - weekday(r.date)))) / (7 * 86400000));
    if (back < 0 || back > 7) continue;
    for (const set of String(r.text).split('·')) { const l = parseLift(set); if (l) volume[7 - back] += Math.round(l.kg * l.reps); }
  }
  const time = new Map<string, { name: string; sport: Sport; min: number }>();
  const since = addDays(today, -89);
  for (const x of days) {
    if (x.date < since || x.date > today) continue;
    for (const a of x.acts ?? []) {
      const sport = sportOfAct(a.type), name = a.type === 'walking' ? 'Caminar' : sport === 'otro' ? actLabel(a) : sportInfo(sport === 'series' || sport === 'larga' ? 'carrera' : sport).label;
      const t = time.get(name) ?? { name, sport: a.type === 'walking' ? 'descanso' as Sport : sport, min: 0 };
      t.min += a.min; time.set(name, t);
    }
  }
  const sports = [...time.values()].map((x) => ({ ...x, min: Math.round(x.min) })).filter((x) => x.min > 0).sort((a, b) => b.min - a.min).slice(0, 6);
  const by = new Map(days.map((x) => [x.date, x.acts ?? []]));
  const real = (date: string) => (by.get(date) ?? []).filter((a) => a.type !== 'walking' && a.min >= 8);
  let last: WidgetPanel['last'] = null;
  for (let i = 0; i < 60 && !last; i++) {
    const date = addDays(today, -i), a = real(date).at(-1);
    if (!a) continue;
    const values: [string, string][] = [['Tiempo', hm(a.min)]];
    if (a.km) values.unshift(['Distancia', `${dec(a.km)} km`]);
    if (a.km && sportOfAct(a.type) === 'carrera') values.push(['Ritmo', `${clock((a.min * 60) / a.km)}/km`]);
    if (a.hr) values.push(['Pulso', String(a.hr)]);
    last = { date, title: actLabel(a), values };
  }
  const first = `${today.slice(0, 7)}-01`;
  const month: WidgetPanel['month'] = { of: today.slice(0, 7), skip: weekday(first) - 1, days: [] };
  for (let date = first; date.slice(0, 7) === month.of; date = addDays(date, 1)) {
    const x = dayItems(doc, date, real(date))[0];
    month.days.push(x ? { sport: x.sport, done: x.done } : null);
  }
  return {
    title: reading(doc, today).title, bb: d?.bb ?? null,
    today: dayItems(doc, today, w.days[weekday(today) - 1].acts),
    next,
    streak: weekStreak(doc, today).now, records: records.slice(0, 5), countdown: countdown(doc) ?? null, muscles, volume, sports, race, last, month,
    week: w.days.map((day) => dayItems(doc, day.date, day.acts).map((x) => ({ sport: x.sport, text: SHORT[x.sport] ?? sportInfo(x.sport).label, done: x.done }))),
    count: w.count, min: Math.round(w.min), km: Math.round(w.km * 10) / 10, at: d?.at ?? 0,
  };
}
