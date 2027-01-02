import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { saveHealth } from './health';
import { saveWorkout } from './midia';
import { panelData } from './panel';
import { __reset, getDoc } from './store';

describe('widget «Entreno»', () => {
  beforeEach(() => __reset());
  it('enseña lo de hoy, lo siguiente y la semana; sin reloj no inventa datos', () => {
    saveWorkout({ date: '2027-01-05', sport: 'gym', title: 'Full body A', detail: 'Hack squat 3×6\n\nRemo 2×10' });
    saveWorkout({ date: '2027-01-07', sport: 'series' });
    const p = panelData(getDoc(), '2027-01-05');
    expect(p).toMatchObject({ bb: null, count: 0, countdown: null, records: [], muscles: [], volume: [0, 0, 0, 0, 0, 0, 0, 0], sports: [], streak: 0, race: { goal: 0, best: 0, runs: [] } });
    expect(p.today).toEqual([{ sport: 'gym', title: 'Full body A', kind: 'Gym', lines: ['Hack squat 3×6', 'Remo 2×10'], done: false }]);
    expect(p.next).toEqual({ date: '2027-01-07', text: 'Series' });
    expect(p.week.map((d) => d.map((c) => c.text))).toEqual([[], ['Gym'], [], ['Series'], [], [], []]);
  });
  it('lo que graba el reloj marca lo previsto, sin repetirlo', () => {
    saveWorkout({ date: '2027-01-05', sport: 'series', title: '6 × 400 m' });
    saveHealth([{ date: '2027-01-05', acts: [{ id: '1', type: 'running', start: '18:00', min: 40, km: 6 }] }], '2027-01-05');
    const p = panelData(getDoc(), '2027-01-05');
    expect(p.today).toHaveLength(1);
    expect(p.today[0]).toMatchObject({ title: '6 × 400 m', done: true });
    expect(p.week[1]).toEqual([{ sport: 'series', text: 'Series', done: true }]);
    expect(p.sports).toEqual([{ name: 'Carrera', sport: 'carrera', min: 40 }]);
    expect(p.race.runs).toEqual([{ date: '2027-01-05', pace: 400 }]);
  });
});
