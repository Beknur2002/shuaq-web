import type { AgeGroup, Card, ChildProfile, Level, SessionLog } from './types';

/** Карточки, которые подходят группе. Остальные остаются доступны в каталоге. */
export function fitsAge(card: Card, group: AgeGroup): boolean {
  if (card.minAge === 'parent') return true;
  if (group === '3-5') return card.minAge <= 5;
  if (group === '6-8') return true;
  // 9–12 (бета): инструменты, истории, саморегуляция, эмоции, внимание и задания на сложных уровнях
  return card.type !== 'game' || ['SR', 'EM', 'AT'].includes(card.dir) || card.minAge >= 4;
}

export function startLevel(child: Pick<ChildProfile, 'ageGroup' | 'speech' | 'attention'>): Level {
  if (child.attention === 'short' || child.speech === 'none') return 0;
  if (child.ageGroup === '9-12') return child.speech === 'fluent' ? 2 : 1;
  if (child.ageGroup === '6-8') return child.speech === 'fluent' || child.attention === 'long' ? 1 : 0;
  return 0;
}

export const maxLevel = (card: Card): Level => (Math.min(2, card.levels.length - 1) as Level);

export function levelFor(child: ChildProfile, card: Card): Level {
  const l = child.levels[card.id] ?? startLevel(child);
  return Math.min(l, maxLevel(card)) as Level;
}

/**
 * Подстройка уровня после занятия:
 * две подряд попытки ≥ 80 % на текущем уровне — уровень выше;
 * попытка < 50 % или досрочная остановка — уровень ниже.
 */
export function adaptLevel(card: Card, current: Level, log: SessionLog[]): Level {
  const mine = log.filter((s) => s.cardId === card.id && s.level === current);
  const last = mine.at(-1);
  if (!last) return current;
  const rate = (s: SessionLog) => (s.total ? s.correct / s.total : 0);
  if (last.stoppedEarly || rate(last) < 0.5) return Math.max(0, current - 1) as Level;
  const prev = mine.at(-2);
  if (prev && rate(prev) >= 0.8 && rate(last) >= 0.8) return Math.min(maxLevel(card), current + 1) as Level;
  return current;
}

export const isoDate = (d: Date): string => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};

const dayIndex = (date: string) => Math.floor(Date.parse(date) / 86400000);

/** Карточки, которые можно ставить в ежедневную программу (без уроков и опросников). */
export const playable = (c: Card) => c.type !== 'lesson' && c.id !== 'SR06';

function lastDone(log: SessionLog[], id: string): string {
  for (let k = log.length - 1; k >= 0; k--) if (log[k].cardId === id) return log[k].date;
  return '';
}

/**
 * План на день: разминка → 1–2 основные карточки по выбранным направлениям → задание «в жизни».
 * Детерминирован по дате, чтобы план не менялся при перезагрузке; давно не повторявшиеся карточки идут первыми.
 * `allowed` — какие карточки доступны (без Plus только бесплатные: рутина не упирается в оплату).
 */
export function dailyPlan(child: ChildProfile, cards: Card[], date: string, allowed: (c: Card) => boolean = () => true): string[] {
  const pool = cards.filter((c) => playable(c) && fitsAge(c, child.ageGroup) && allowed(c));
  const day = dayIndex(date);
  const warmups = pool.filter((c) => c.dir === 'SR' && (c.engine === 'G10' || c.engine === 'G12' || c.id === 'SR13'));
  const warm = warmups.length ? warmups[day % warmups.length] : undefined;

  const focus: string[] = child.focus.length ? child.focus.filter((d) => d !== 'PR') : ['AT', 'SP', 'EM', 'CG'];
  const main = pool
    .filter((c) => focus.includes(c.dir) && c.type !== 'task' && c.id !== warm?.id)
    .sort((a, b) => (lastDone(child.log, a.id) || '0').localeCompare(lastDone(child.log, b.id) || '0') || a.id.localeCompare(b.id));
  const mainPick: Card[] = [];
  const usedDirs = new Set<string>();
  const rotated = main.length ? [...main.slice(day % main.length), ...main.slice(0, day % main.length)] : [];
  // старые первыми, но с ротацией по дням и разными направлениями
  for (const c of [...main.filter((x) => !lastDone(child.log, x.id)), ...rotated]) {
    if (mainPick.length >= (child.attention === 'short' ? 1 : 2)) break;
    if (mainPick.includes(c) || (usedDirs.has(c.dir) && focus.length > 1)) continue;
    mainPick.push(c);
    usedDirs.add(c.dir);
  }

  const tasks = pool.filter((c) => c.type === 'task' || c.dir === 'DL');
  const task = tasks.length ? tasks[(day + 1) % tasks.length] : undefined;

  return [warm, ...mainPick, task].filter((c): c is Card => !!c).map((c) => c.id).filter((id, k, a) => a.indexOf(id) === k);
}

/** Урок недели: по кругу по номеру недели. */
export function weekLesson(cards: Card[], date: string): Card | undefined {
  const lessons = cards.filter((c) => c.type === 'lesson');
  if (!lessons.length) return undefined;
  const week = Math.floor((dayIndex(date) + 3) / 7);
  return lessons[week % lessons.length];
}

/** Дни текущей недели (пн–вс) и были ли в них занятия. */
export function weekDots(log: SessionLog[], today: string): { date: string; done: boolean }[] {
  const d = new Date(`${today}T12:00:00`);
  const dow = (d.getDay() + 6) % 7;
  const monday = new Date(d.getTime() - dow * 86400000);
  const days = new Set(log.map((s) => s.date));
  return Array.from({ length: 7 }, (_, k) => {
    const date = isoDate(new Date(monday.getTime() + k * 86400000));
    return { date, done: days.has(date) };
  });
}

/** Количество занятых дней по датам за последние n дней (для графика прогресса). */
export function sessionsByDay(log: SessionLog[], today: string, n = 30): { date: string; count: number }[] {
  const end = Date.parse(`${today}T12:00:00`);
  return Array.from({ length: n }, (_, k) => {
    const date = isoDate(new Date(end - (n - 1 - k) * 86400000));
    return { date, count: log.filter((s) => s.date === date).length };
  });
}
