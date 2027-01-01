// Widget «Entreno»: lo principal de Mi día › Yo.
import { healthDays, hm, reading, weekOf } from './health';
import { sportInfo, workoutText } from './midia';
import { addDays, weekday } from './planner';
import { live } from './grading';
import type { Doc, Workout } from './types';

export interface WidgetPanel {
  level: 'bien' | 'normal' | 'suave' | 'sin';
  title: string;
  bb: number | null;
  sleep: string; score: number | null; hrv: number | null; rhr: number | null;
  /** Próximos entrenos sin hacer (los dos primeros desde hoy). */
  next: { date: string; text: string }[];
  /** Lunes a domingo: 2 hecho, 1 previsto, 0 nada. */
  week: number[];
  count: number; min: number; km: number;
  /** A qué hora se leyó el reloj (milisegundos), o 0. */
  at: number;
}

const text = (w: Workout) => `${sportInfo(w.sport).icon} ${[workoutText(w).label, workoutText(w).extra].filter(Boolean).join(' · ')}`;

export function panelData(doc: Doc, today: string): WidgetPanel {
  const d = healthDays(doc).find((x) => x.date === today), r = reading(doc, today);
  const monday = addDays(today, 1 - weekday(today)), w = weekOf(doc, monday);
  const plan = live(doc.workouts).filter((x) => x.sport !== 'descanso');
  return {
    level: r.level, title: r.title, bb: d?.bb ?? null,
    sleep: d?.sleep ? hm(d.sleep) : '', score: d?.score ?? null, hrv: d?.hrv ?? null, rhr: d?.rhr ?? null,
    next: plan.filter((x) => !x.done && x.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 2).map((x) => ({ date: x.date, text: text(x) })),
    week: w.days.map((day) => day.acts.length || plan.some((x) => x.date === day.date && x.done) ? 2 : plan.some((x) => x.date === day.date) ? 1 : 0),
    count: w.count, min: Math.round(w.min), km: Math.round(w.km * 10) / 10, at: d?.at ?? 0,
  };
}
