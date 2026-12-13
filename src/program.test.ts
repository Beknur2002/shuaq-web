import { CARDS, cardById } from './content/cards';
import { adaptLevel, dailyPlan, fitsAge, sessionsByDay, startLevel, weekDots, weekLesson } from './program';
import { buildIcs } from './screens/reminder';
import type { ChildProfile, SessionLog } from './types';

const child = (p: Partial<ChildProfile> = {}): ChildProfile => ({
  id: 'c1', name: '', ageGroup: '3-5', childLang: 'kk', focus: ['AT', 'SP'], speech: 'words',
  sensitive: [], attention: 'mid', interest: 'animals', levels: {}, log: [], createdAt: '2026-12-01', ...p,
});

describe('программа на день', () => {
  it('3–4 разные карточки без уроков и опросника, есть разминка и дело', () => {
    const plan = dailyPlan(child(), CARDS, '2026-12-14');
    expect(plan.length).toBeGreaterThanOrEqual(3);
    expect(plan.length).toBeLessThanOrEqual(4);
    expect(new Set(plan).size).toBe(plan.length);
    const cards = plan.map((id) => cardById(id)!);
    expect(cards.some((c) => c.type === 'lesson' || c.id === 'SR06')).toBe(false);
    expect(cards[0].dir).toBe('SR');
    expect(cards.some((c) => c.dir === 'AT' || c.dir === 'SP')).toBe(true);
  });

  it('при коротком внимании — одна основная карточка', () => {
    const plan = dailyPlan(child({ attention: 'short' }), CARDS, '2026-12-14');
    expect(plan.length).toBeLessThanOrEqual(3);
  });

  it('план одинаковый в течение дня и меняется по дням', () => {
    const c = child();
    expect(dailyPlan(c, CARDS, '2026-12-14')).toEqual(dailyPlan(c, CARDS, '2026-12-14'));
    const week = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17'].map((d) => dailyPlan(c, CARDS, d).join());
    expect(new Set(week).size).toBeGreaterThan(1);
  });

  it('учитывает возрастную группу', () => {
    const at13 = cardById('AT13')!; // 5+
    expect(fitsAge(at13, '3-5')).toBe(true);
    const em11 = cardById('EM11')!;
    expect(fitsAge(em11, '9-12')).toBe(true);
    const cg11 = cardById('CG11')!; // игра 2+ про причину и следствие — не для 9–12
    expect(fitsAge(cg11, '9-12')).toBe(false);
  });
});

describe('уровни', () => {
  const card = cardById('AT02')!;
  const s = (correct: number, total: number, extra: Partial<SessionLog> = {}): SessionLog => ({ cardId: 'AT02', date: '2026-12-14', level: 0, correct, total, ...extra });

  it('стартовый уровень зависит от речи, внимания и группы', () => {
    expect(startLevel({ ageGroup: '3-5', speech: 'phrases', attention: 'mid' })).toBe(0);
    expect(startLevel({ ageGroup: '6-8', speech: 'fluent', attention: 'mid' })).toBe(1);
    expect(startLevel({ ageGroup: '9-12', speech: 'fluent', attention: 'long' })).toBe(2);
    expect(startLevel({ ageGroup: '9-12', speech: 'none', attention: 'long' })).toBe(0);
  });

  it('две успешные попытки подряд — уровень выше', () => {
    expect(adaptLevel(card, 0, [s(5, 5), s(4, 5)])).toBe(1);
    expect(adaptLevel(card, 0, [s(5, 5)])).toBe(0);
  });

  it('неудача или остановка — уровень ниже, но не ниже А', () => {
    expect(adaptLevel(card, 1, [s(1, 5, { level: 1 })])).toBe(0);
    expect(adaptLevel(card, 1, [s(5, 5, { level: 1, stoppedEarly: true })])).toBe(0);
    expect(adaptLevel(card, 0, [s(0, 5)])).toBe(0);
  });

  it('не выше максимального уровня карточки', () => {
    const one = cardById('SP02')!; // один уровень
    expect(adaptLevel(one, 0, [{ ...s(1, 1), cardId: 'SP02' }, { ...s(1, 1), cardId: 'SP02' }])).toBe(0);
  });
});

describe('неделя, прогресс и напоминание', () => {
  it('неделя с понедельника, отмечены дни с занятиями', () => {
    const dots = weekDots([{ cardId: 'AT01', date: '2026-12-15', level: 0, correct: 1, total: 1 }], '2026-12-16');
    expect(dots[0].date).toBe('2026-12-14');
    expect(dots.map((d) => d.done)).toEqual([false, true, false, false, false, false, false]);
  });

  it('урок недели — всегда урок', () => {
    expect(weekLesson(CARDS, '2026-12-14')?.type).toBe('lesson');
  });

  it('30 дней прогресса заканчиваются сегодня', () => {
    const days = sessionsByDay([], '2026-12-14');
    expect(days).toHaveLength(30);
    expect(days.at(-1)?.date).toBe('2026-12-14');
  });

  it('файл календаря с ежедневным повтором и временем', () => {
    const ics = buildIcs('ru', '18:30', new Date('2026-12-14T10:00:00'));
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('DTSTART:20261214T183000');
    expect(ics).toContain('SUMMARY:Занятие Shuaq');
  });
});
