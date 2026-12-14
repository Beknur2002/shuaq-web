import { isoDate, levelFor } from './program';
import type { Card, ChildProfile, Dir, Level } from './types';

/**
 * Итоги занятий за период: для экрана «Прогресс» (Plus) и отчёта для специалиста.
 * Все расчёты по журналу на устройстве, без сервера.
 */

export interface CardStat {
  card: Card;
  sessions: number;
  /** Доля верных ответов, 0–1 (null, если карточка без подсчёта ответов). */
  rate: number | null;
  /** Уровень на первом занятии периода и сейчас. */
  levelFrom: Level;
  levelNow: Level;
  earlyStops: number;
}

export interface DirStat { dir: Dir; sessions: number; cards: number }

export interface PeriodReport {
  from: string;
  to: string;
  days: number;
  sessions: number;
  earlyStops: number;
  byDir: DirStat[];
  byCard: CardStat[];
  /** Уровень вырос. */
  improved: CardStat[];
  /** Пока трудно: меньше половины верных или 2+ досрочные остановки. */
  struggling: CardStat[];
}

export const periodStart = (today: string, days: number): string =>
  isoDate(new Date(Date.parse(`${today}T12:00:00`) - (days - 1) * 86400000));

export function buildReport(child: ChildProfile, cards: Card[], from: string, to: string): PeriodReport {
  const log = child.log.filter((s) => s.date >= from && s.date <= to);
  const done = log.filter((s) => !s.stoppedEarly);
  const ids = [...new Set(log.map((s) => s.cardId))];

  const byCard: CardStat[] = ids
    .map((id) => cards.find((c) => c.id === id))
    .filter((c): c is Card => !!c && c.type !== 'lesson')
    .map((card) => {
      const mine = log.filter((s) => s.cardId === card.id);
      const ok = mine.filter((s) => !s.stoppedEarly);
      const total = ok.reduce((n, s) => n + s.total, 0);
      return {
        card,
        sessions: ok.length,
        rate: total ? ok.reduce((n, s) => n + s.correct, 0) / total : null,
        levelFrom: mine[0].level,
        levelNow: levelFor(child, card),
        earlyStops: mine.length - ok.length,
      };
    })
    .sort((a, b) => b.sessions - a.sessions || a.card.id.localeCompare(b.card.id));

  const dirs = [...new Set(byCard.map((s) => s.card.dir))];
  const byDir: DirStat[] = dirs
    .map((dir) => ({ dir, sessions: byCard.filter((s) => s.card.dir === dir).reduce((n, s) => n + s.sessions, 0), cards: byCard.filter((s) => s.card.dir === dir).length }))
    .sort((a, b) => b.sessions - a.sessions);

  return {
    from,
    to,
    days: new Set(done.map((s) => s.date)).size,
    sessions: done.length,
    earlyStops: log.length - done.length,
    byDir,
    byCard,
    improved: byCard.filter((s) => s.levelNow > s.levelFrom),
    struggling: byCard.filter((s) => (s.rate !== null && s.sessions >= 2 && s.rate < 0.5) || s.earlyStops >= 2),
  };
}
