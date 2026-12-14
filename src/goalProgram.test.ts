import { CARDS } from './content/cards';
import { REVIEW_GOAL, WEEK_GOALS } from './content/goals';
import { pickProgramDirs, programWeek, todayPlan, weekCards, weekDaysDone, weekGoal } from './goalProgram';
import { dailyPlan } from './program';
import type { ChildProfile, GoalProgram } from './types';

const child = (p: Partial<ChildProfile> = {}): ChildProfile => ({
  id: 'c1', name: '', ageGroup: '3-5', childLang: 'ru', focus: ['SP', 'EM'], speech: 'words',
  sensitive: [], attention: 'mid', interest: 'animals', levels: {}, log: [], createdAt: '2026-12-01', ...p,
});
const prog: GoalProgram = { startedAt: '2026-12-14', dirs: ['SP', 'EM', 'SP'] };
const all = () => true;

describe('программа на 4 недели', () => {
  it('направления недель берутся из целей анкеты по кругу', () => {
    expect(pickProgramDirs(['SP', 'EM'])).toEqual(['SP', 'EM', 'SP']);
    expect(pickProgramDirs(['CG'])).toEqual(['CG', 'CG', 'CG']);
    expect(pickProgramDirs(['PR'])).toEqual(['SP', 'AT', 'EM']); // без целей — речь, внимание, эмоции
  });

  it('неделя считается от даты начала, после 4 недель программа завершена', () => {
    expect(programWeek(prog, '2026-12-14')).toBe(0);
    expect(programWeek(prog, '2026-12-20')).toBe(0);
    expect(programWeek(prog, '2026-12-21')).toBe(1);
    expect(programWeek(prog, '2027-01-04')).toBe(3);
    expect(programWeek(prog, '2027-01-11')).toBe(4);
  });

  it('повтор направления даёт следующий шаг, 4-я неделя — закрепление', () => {
    expect(weekGoal(prog, 0)).toEqual({ dir: 'SP', goal: WEEK_GOALS.SP[0] });
    expect(weekGoal(prog, 2)).toEqual({ dir: 'SP', goal: WEEK_GOALS.SP[1] });
    expect(weekGoal(prog, 3)).toEqual({ dir: null, goal: REVIEW_GOAL });
  });

  it('карточки недели — только её направления, по возрасту и доступу', () => {
    const w0 = weekCards(child(), CARDS, prog, 0, all);
    expect(w0.length).toBeGreaterThanOrEqual(2);
    expect(w0.every((c) => c.dir === 'SP' && c.type !== 'lesson')).toBe(true);
    const freeOnly = weekCards(child(), CARDS, prog, 0, (c) => c.access === 'free');
    expect(freeOnly.every((c) => c.access === 'free')).toBe(true);
    const review = weekCards(child(), CARDS, prog, 3, all);
    expect(new Set(review.map((c) => c.dir))).toEqual(new Set(['SP', 'EM']));
  });

  it('план на день во время программы берёт основные карточки из направления недели', () => {
    const c = child({ focus: ['CG'], program: prog });
    const plan = todayPlan(c, CARDS, '2026-12-22', all, true).map((id) => CARDS.find((x) => x.id === id)!);
    const main = plan.filter((x) => x.dir !== 'SR' && x.dir !== 'DL' && x.type !== 'task');
    expect(main.length).toBeGreaterThan(0);
    expect(main.every((x) => x.dir === 'EM')).toBe(true); // неделя 2 — эмоции, хотя в анкете теперь мышление
    // без Plus программа на план не влияет
    expect(todayPlan(c, CARDS, '2026-12-22', all, false)).toEqual(dailyPlan(c, CARDS, '2026-12-22'));
    // после 4 недель — снова цели из анкеты
    expect(todayPlan(c, CARDS, '2027-01-12', all, true)).toEqual(dailyPlan(c, CARDS, '2027-01-12'));
  });

  it('дни занятий недели: считаются разные дни, досрочные остановки не в счёт', () => {
    const log = [
      { cardId: 'SP01', date: '2026-12-14', level: 0 as const, correct: 1, total: 1 },
      { cardId: 'SP02', date: '2026-12-14', level: 0 as const, correct: 1, total: 1 },
      { cardId: 'SP01', date: '2026-12-16', level: 0 as const, correct: 0, total: 1, stoppedEarly: true },
      { cardId: 'SP01', date: '2026-12-17', level: 0 as const, correct: 1, total: 1 },
      { cardId: 'SP01', date: '2026-12-22', level: 0 as const, correct: 1, total: 1 },
    ];
    expect(weekDaysDone(log, prog, 0)).toBe(2);
    expect(weekDaysDone(log, prog, 1)).toBe(1);
  });
});
