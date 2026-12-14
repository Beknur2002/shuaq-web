import { REVIEW_GOAL, WEEK_GOALS, type WeekGoal } from './content/goals';
import { dailyPlan, fitsAge, isoDate, playable } from './program';
import type { Card, ChildProfile, Dir, GoalProgram, SessionLog } from './types';

/**
 * Программа на 4 недели по целям (Plus): недели 1–3 посвящены направлениям из анкеты, неделя 4 — закреплению.
 * Пока программа идёт, основные карточки плана на день берутся из направления текущей недели.
 */
export const PROGRAM_WEEKS = 4;
/** Сколько дней с занятиями в неделю считаем хорошим ритмом. */
export const WEEK_TARGET_DAYS = 4;
const DEFAULT_DIRS: Dir[] = ['SP', 'AT', 'EM'];
const DAY = 86400000;

export function pickProgramDirs(focus: Dir[]): Dir[] {
  const f = focus.filter((d) => d !== 'PR');
  const src = f.length ? f : DEFAULT_DIRS;
  return [0, 1, 2].map((i) => src[i % src.length]);
}

export const startProgram = (child: Pick<ChildProfile, 'focus'>, date: string): GoalProgram => ({ startedAt: date, dirs: pickProgramDirs(child.focus) });

/** Номер недели 0–3; 4 — программа завершена. */
export function programWeek(p: GoalProgram, date: string): number {
  const days = Math.floor((Date.parse(date) - Date.parse(p.startedAt)) / DAY);
  return Math.min(PROGRAM_WEEKS, Math.max(0, Math.floor(days / 7)));
}

export function weekRange(p: GoalProgram, k: number): { from: string; to: string } {
  const start = Date.parse(`${p.startedAt}T12:00:00`) + k * 7 * DAY;
  return { from: isoDate(new Date(start)), to: isoDate(new Date(start + 6 * DAY)) };
}

export function weekGoal(p: GoalProgram, k: number): { dir: Dir | null; goal: WeekGoal } {
  if (k >= PROGRAM_WEEKS - 1) return { dir: null, goal: REVIEW_GOAL };
  const dir = p.dirs[k] as Exclude<Dir, 'PR'>;
  const step = p.dirs.slice(0, k).filter((d) => d === dir).length;
  return { dir, goal: WEEK_GOALS[dir][Math.min(1, step)] };
}

const byEase = (a: Card, b: Card) => (a.minAge === 'parent' ? 0 : a.minAge) - (b.minAge === 'parent' ? 0 : b.minAge) || a.id.localeCompare(b.id);

/** Карточки недели: 4 карточки направления (при повторе направления — следующие), на 4-й неделе — по 2 из каждого направления программы. */
export function weekCards(child: ChildProfile, cards: Card[], p: GoalProgram, k: number, allowed: (c: Card) => boolean): Card[] {
  const pool = cards.filter((c) => playable(c) && fitsAge(c, child.ageGroup) && allowed(c)).sort(byEase);
  const { dir } = weekGoal(p, k);
  if (!dir) return [...new Set(p.dirs)].flatMap((d) => pool.filter((c) => c.dir === d).slice(0, 2)).slice(0, 6);
  const mine = pool.filter((c) => c.dir === dir);
  const step = p.dirs.slice(0, k).filter((d) => d === dir).length;
  if (mine.length <= 4) return mine;
  const from = (step * 2) % mine.length;
  return [...mine.slice(from), ...mine.slice(0, from)].slice(0, 4);
}

/** Направления для плана на день, пока программа идёт; null — программы нет или она завершена. */
export function programFocus(p: GoalProgram | undefined, date: string): Dir[] | null {
  if (!p) return null;
  const k = programWeek(p, date);
  if (k >= PROGRAM_WEEKS) return null;
  const { dir } = weekGoal(p, k);
  return dir ? [dir] : [...new Set(p.dirs)];
}

/** Сколько разных дней в неделе k были законченные занятия. */
export function weekDaysDone(log: SessionLog[], p: GoalProgram, k: number): number {
  const { from, to } = weekRange(p, k);
  return new Set(log.filter((s) => !s.stoppedEarly && s.date >= from && s.date <= to).map((s) => s.date)).size;
}

/** План на сегодня с учётом программы: пока она идёт (и есть Plus), основные карточки — из направления недели. */
export function todayPlan(child: ChildProfile, cards: Card[], date: string, allowed: (c: Card) => boolean, programOn: boolean): string[] {
  const focus = programOn ? programFocus(child.program, date) : null;
  return dailyPlan(focus ? { ...child, focus } : child, cards, date, allowed);
}
