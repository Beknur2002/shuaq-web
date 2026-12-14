import type { Card } from './types';

/**
 * Доступ к Shuaq Plus: что бесплатно, что в Plus.
 * Документ с решениями: 02_Продукт/05_Бесплатно_и_Plus.md.
 * Безопасность ребёнка («Мне тяжело», лимит, тихий режим, подстройка уровня) сюда не входит: она всегда бесплатна.
 */

export type Plan = 'free' | 'trial' | 'plus';
export type AccessSource = 'trial' | 'payment' | 'code' | 'gift' | 'grant';

/** Доступ, как его выдаст сервер (этап C). До сервера у всех `free`. */
export interface Access {
  plan: Plan;
  /** ISO-дата окончания для trial и plus. */
  until?: string;
  source?: AccessSource;
}

export type Feature =
  | 'allCards'     // все карточки, план из всех карточек
  | 'program'      // программа на 4 недели по целям
  | 'fullHistory'  // вся история прогресса, итоги месяца
  | 'pdfReport'    // отчёт для специалиста
  | 'ownPhotos'    // свои фото в расписании, историях, коммуникаторе
  | 'printables'   // распечатки
  | 'courses'      // все уроки и мини-курсы для родителя
  | 'children3'    // до 3 профилей детей
  | 'sync';        // несколько устройств

export const FREE_ACCESS: Access = { plan: 'free' };
export const BETA_ACCESS: Access = { plan: 'plus', source: 'grant' };

/** После окончания Plus ещё столько дней всё открыто. */
export const GRACE_DAYS = 3;
export const FREE_HISTORY_DAYS = 7;
export const CHILD_LIMIT = { free: 1, plus: 3 } as const;

/**
 * Бета: всё открыто. Выключается переменной окружения VITE_BETA_ALL_OPEN=false
 * (так можно заранее посмотреть, как сайт выглядит без Plus).
 */
export const BETA_ALL_OPEN: boolean = import.meta.env?.VITE_BETA_ALL_OPEN !== 'false';

/** Действует ли Plus на момент `now` (с учётом дней после окончания). */
export function isPlus(a: Access, now: Date = new Date()): boolean {
  if (a.plan === 'free') return false;
  if (!a.until) return true;
  return now.getTime() <= Date.parse(a.until) + GRACE_DAYS * 86400000;
}

/** Доступ, с которым работает сайт: на бете всем Plus. */
export const effectiveAccess = (stored: Access | undefined, beta: boolean = BETA_ALL_OPEN): Access =>
  beta ? BETA_ACCESS : stored ?? FREE_ACCESS;

/** Можно ли пользоваться возможностью. Все возможности списка — это Plus. */
export const can = (_feature: Feature, a: Access, now?: Date): boolean => isPlus(a, now);

/** Открыта ли карточка: бесплатные всегда, платные — с Plus. */
export const cardOpen = (card: Card, a: Access, now?: Date): boolean => card.access === 'free' || can('allCards', a, now);

export const childLimit = (a: Access, now?: Date): number => (can('children3', a, now) ? CHILD_LIMIT.plus : CHILD_LIMIT.free);

/** Сколько дней истории показывать в прогрессе (null — всю). */
export const historyDays = (a: Access, now?: Date): number | null => (can('fullHistory', a, now) ? null : FREE_HISTORY_DAYS);
