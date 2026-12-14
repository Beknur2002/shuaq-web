import { CARDS } from './content/cards';
import { buildReport, periodStart } from './report';
import type { ChildProfile, SessionLog } from './types';

const s = (cardId: string, date: string, correct: number, total: number, level: 0 | 1 | 2 = 0, stoppedEarly = false): SessionLog =>
  ({ cardId, date, correct, total, level, ...(stoppedEarly ? { stoppedEarly } : {}) });

const child = (log: SessionLog[], levels: ChildProfile['levels'] = {}): ChildProfile => ({
  id: 'c1', name: 'Айша', ageGroup: '3-5', childLang: 'ru', focus: ['SP'], speech: 'words',
  sensitive: [], attention: 'mid', interest: 'animals', levels, log, createdAt: '2026-11-01',
});

describe('отчёт за период', () => {
  it('начало периода: 7 дней включая сегодня', () => {
    expect(periodStart('2026-12-14', 7)).toBe('2026-12-08');
    expect(periodStart('2026-12-14', 1)).toBe('2026-12-14');
  });

  it('считает дни, занятия, досрочные остановки и только внутри периода', () => {
    const log = [
      s('SP01', '2026-11-20', 5, 5), // до периода
      s('SP01', '2026-12-01', 4, 5),
      s('SP01', '2026-12-01', 5, 5),
      s('EM01', '2026-12-03', 0, 1, 0, true),
      s('EM01', '2026-12-05', 3, 4),
    ];
    const r = buildReport(child(log), CARDS, '2026-12-01', '2026-12-14');
    expect(r.sessions).toBe(3);
    expect(r.days).toBe(2);
    expect(r.earlyStops).toBe(1);
    const sp = r.byCard.find((x) => x.card.id === 'SP01')!;
    expect(sp.sessions).toBe(2);
    expect(sp.rate).toBeCloseTo(0.9);
    expect(r.byDir[0]).toEqual({ dir: 'SP', sessions: 2, cards: 1 });
  });

  it('«уровень вырос» и «пока трудно»', () => {
    const log = [
      s('SP01', '2026-12-02', 5, 5, 0), s('SP01', '2026-12-03', 5, 5, 0),
      s('CG01', '2026-12-02', 1, 5), s('CG01', '2026-12-04', 2, 5),
      s('AT01', '2026-12-05', 0, 1, 0, true), s('AT01', '2026-12-06', 0, 1, 0, true),
    ];
    const r = buildReport(child(log, { SP01: 1 }), CARDS, '2026-12-01', '2026-12-14');
    expect(r.improved.map((x) => x.card.id)).toEqual(['SP01']);
    expect(r.struggling.map((x) => x.card.id).sort()).toEqual(['AT01', 'CG01']);
  });

  it('уроки для родителя в отчёт по карточкам не попадают', () => {
    const r = buildReport(child([s('PR01', '2026-12-02', 1, 1)]), CARDS, '2026-12-01', '2026-12-14');
    expect(r.byCard).toEqual([]);
  });

  it('пустой период — нули, без ошибок', () => {
    const r = buildReport(child([]), CARDS, '2026-12-01', '2026-12-14');
    expect(r).toMatchObject({ days: 0, sessions: 0, earlyStops: 0, byCard: [], improved: [], struggling: [] });
  });
});
