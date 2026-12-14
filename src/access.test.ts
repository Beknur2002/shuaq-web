import { BETA_ACCESS, FREE_ACCESS, can, cardOpen, childLimit, effectiveAccess, historyDays, isPlus } from './access';
import { CARDS, cardById } from './content/cards';
import { dailyPlan } from './program';
import type { ChildProfile } from './types';

const now = new Date('2026-12-14T12:00:00Z');
const child = (p: Partial<ChildProfile> = {}): ChildProfile => ({
  id: 'c1', name: '', ageGroup: '3-5', childLang: 'kk', focus: ['AT', 'SP', 'EM', 'CG'], speech: 'words',
  sensitive: [], attention: 'mid', interest: 'animals', levels: {}, log: [], createdAt: '2026-12-01', ...p,
});

describe('доступ к Plus', () => {
  it('бесплатно: только бесплатные карточки, 1 ребёнок, 7 дней истории', () => {
    expect(can('allCards', FREE_ACCESS, now)).toBe(false);
    expect(cardOpen(cardById('SR01')!, FREE_ACCESS, now)).toBe(true);
    expect(cardOpen(cardById('SR02')!, FREE_ACCESS, now)).toBe(false);
    expect(childLimit(FREE_ACCESS, now)).toBe(1);
    expect(historyDays(FREE_ACCESS, now)).toBe(7);
  });

  it('Plus и пробный период открывают всё', () => {
    for (const a of [{ plan: 'plus' as const, until: '2027-01-01' }, { plan: 'trial' as const, until: '2026-12-20' }]) {
      expect(can('allCards', a, now)).toBe(true);
      expect(childLimit(a, now)).toBe(3);
      expect(historyDays(a, now)).toBeNull();
    }
  });

  it('после окончания Plus ещё 3 дня всё открыто, потом бесплатная версия', () => {
    const a = { plan: 'plus' as const, until: '2026-12-12T12:00:00Z' };
    expect(isPlus(a, now)).toBe(true); // прошло 2 дня
    expect(isPlus(a, new Date('2026-12-16T12:00:00Z'))).toBe(false); // прошло 4 дня
  });

  it('на бете у всех Plus, без беты — сохранённый доступ', () => {
    expect(effectiveAccess(undefined, true)).toEqual(BETA_ACCESS);
    expect(effectiveAccess(undefined, false)).toEqual(FREE_ACCESS);
  });
});

describe('план на день без Plus', () => {
  const free = (id: string) => cardById(id)!.access === 'free';

  it('собирается только из бесплатных карточек и не пустой — для всех возрастов и дней', () => {
    for (const ageGroup of ['3-5', '6-8', '9-12'] as const)
      for (const date of ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']) {
        const plan = dailyPlan(child({ ageGroup }), CARDS, date, (c) => cardOpen(c, FREE_ACCESS, now));
        expect(plan.length).toBeGreaterThanOrEqual(2);
        expect(plan.every(free)).toBe(true);
      }
  });

  it('с Plus в план попадают и платные карточки', () => {
    const plans = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']
      .flatMap((d) => dailyPlan(child({ ageGroup: '6-8' }), CARDS, d, (c) => cardOpen(c, BETA_ACCESS, now)));
    expect(plans.some((id) => !free(id))).toBe(true);
  });
});
