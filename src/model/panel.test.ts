import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { saveWorkout } from './midia';
import { panelData } from './panel';
import { __reset, getDoc } from './store';

describe('widget «Entreno»', () => {
  beforeEach(() => __reset());
  it('enseña lo previsto y la semana; sin reloj no inventa datos', () => {
    saveWorkout({ date: '2027-01-05', sport: 'gym', title: 'Full body A' });
    saveWorkout({ date: '2027-01-07', sport: 'series' });
    const p = panelData(getDoc(), '2027-01-05');
    expect(p).toMatchObject({ bb: null, level: 'sin', sleep: '', count: 0, week: [0, 1, 0, 1, 0, 0, 0] });
    expect(p.next.map((n) => n.date)).toEqual(['2027-01-05', '2027-01-07']);
    expect(p.next[0].text).toContain('Full body A');
  });
});
