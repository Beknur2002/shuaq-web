export type Lang = 'ru' | 'kk';
export type L10n = { ru: string; kk: string };

/** Направления курса. */
export type Dir = 'SR' | 'AT' | 'SP' | 'EM' | 'CG' | 'MT' | 'DL' | 'PR';
export const DIRS: Dir[] = ['SR', 'AT', 'SP', 'EM', 'CG', 'MT', 'DL', 'PR'];

export type CardType = 'game' | 'task' | 'tool' | 'lesson';
/** 0 = уровень А, 1 = Б, 2 = В. */
export type Level = 0 | 1 | 2;
export type AgeGroup = '3-5' | '6-8' | '9-12';

export type EngineId =
  | 'G01' | 'G03' | 'G04' | 'G05' | 'G06' | 'G08' | 'G10' | 'G11' | 'G12'
  | 'T01' | 'T02' | 'T03' | 'T04' | 'T05' | 'T06';

export interface Card {
  id: string;
  dir: Dir;
  type: CardType;
  engine: EngineId;
  access: 'free' | 'paid';
  /** Минимальный рекомендуемый возраст или 'parent' для материалов родителю. */
  minAge: number | 'parent';
  title: L10n;
  goal: L10n;
  /** Короткая инструкция для родителя: как проводить. */
  parent: L10n;
  /** Как перенести навык в обычную жизнь. */
  transfer?: L10n;
  /** Предупреждение по безопасности, показывается родителю до старта. */
  safety?: L10n;
  /** Настройки движка для уровней А, Б, В (или один уровень, если уровни не нужны). */
  levels: unknown[];
}

export interface Result {
  correct: number;
  total: number;
}

export interface EngineProps<C = unknown> {
  config: C;
  lang: Lang;
  onDone: (r: Result) => void;
}

export interface SessionLog {
  cardId: string;
  date: string; // YYYY-MM-DD
  level: Level;
  correct: number;
  total: number;
  stoppedEarly?: boolean;
}

export interface ChildProfile {
  id: string;
  name: string;
  ageGroup: AgeGroup;
  /** Язык озвучки и заданий для ребёнка (может отличаться от языка интерфейса). */
  childLang: Lang;
  focus: Dir[];
  speech: 'none' | 'words' | 'phrases' | 'fluent';
  sensitive: ('sound' | 'light' | 'touch')[];
  attention: 'short' | 'mid' | 'long';
  interest: 'animals' | 'transport' | 'space' | 'food' | 'other';
  levels: Record<string, Level>;
  log: SessionLog[];
  /** Программа на 4 недели по целям (Plus). */
  program?: GoalProgram;
  /** Мини-курсы для родителя: id курса → номера пройденных шагов. */
  courses?: Record<string, number[]>;
  createdAt: string;
}

/** Программа на 4 недели: недели 1–3 — по направлению, неделя 4 — закрепление. */
export interface GoalProgram {
  /** Дата начала, YYYY-MM-DD. */
  startedAt: string;
  /** Направления недель 1–3. */
  dirs: Dir[];
}

export interface Settings {
  uiLang: Lang;
  sound: boolean;
  speech: boolean;
  reduceMotion: boolean;
  sessionLimitMin: 10 | 15 | 20;
  reminderTime: string; // HH:MM
}

export interface AppState {
  consentAt: string | null;
  /** Доступ к Plus, как его выдал сервер (появится на этапе C). */
  access?: import('./access').Access;
  settings: Settings;
  children: ChildProfile[];
  activeChildId: string | null;
}
