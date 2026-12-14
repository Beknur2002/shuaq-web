import type { WordKey } from '../lexicon';
import type { L10n } from '../types';

const L = (ru: string, kk: string): L10n => ({ ru, kk });

export type SheetId = 'schedule' | 'firstthen' | 'want' | 'emotions' | 'calm';
export type SheetLayout = 'strip' | 'firstthen' | 'grid';

export interface Sheet {
  id: SheetId;
  icon: string;
  layout: SheetLayout;
  title: L10n;
  hint: L10n;
  /** Подсказка, как пользоваться распечаткой (печатается внизу листа). */
  howTo: L10n;
  words: WordKey[];
  /** Слова, отмеченные по умолчанию (для расписания — обычный день). */
  preset?: WordKey[];
  /** Карточка, из которой ведёт кнопка «Распечатать». */
  cardId?: string;
}

const ROUTINE: WordKey[] = ['r_wake', 'r_wash', 'r_breakfast', 'r_dress', 'r_shoes', 'r_walk', 'r_lesson', 'r_lunch', 'r_nap', 'r_play', 'r_draw', 'r_book', 'r_cartoon', 'r_tidy', 'r_swing', 'r_dinner', 'r_bath', 'r_sleep'];

export const SHEETS: Sheet[] = [
  {
    id: 'schedule', icon: 'calendar', layout: 'strip', cardId: 'DL01',
    title: L('Расписание дня', 'Күн тәртібі'),
    hint: L('Полоска на стену: отметьте, что будет сегодня', 'Қабырғаға жолақ: бүгін не болатынын белгілеңіз'),
    howTo: L('Повесьте на уровне глаз ребёнка. Утром пройдите по расписанию вместе, сделанное отмечайте галочкой или закрывайте.', 'Баланың көз деңгейіне іліңіз. Таңертең кестені бірге қарап шығыңыз, орындалғанын белгілеңіз не жабыңыз.'),
    words: ROUTINE,
    preset: ['r_wake', 'r_wash', 'r_breakfast', 'r_dress', 'r_walk', 'r_lunch', 'r_nap', 'r_play', 'r_dinner', 'r_bath', 'r_sleep'],
  },
  {
    id: 'firstthen', icon: 'target', layout: 'firstthen', cardId: 'AT10',
    title: L('Сначала → потом', 'Алдымен → содан кейін'),
    hint: L('Доска и карточки, чтобы вырезать', 'Тақта және қиып алатын карточкалар'),
    howTo: L('Вырежьте карточки. Положите в «Сначала» короткое дело, в «Потом» — то, что можно дать сразу после. Выполняйте обещание.', 'Карточкаларды қиып алыңыз. «Алдымен» ішіне қысқа іс, «Содан кейін» ішіне бірден беруге болатынды салыңыз. Уәдеңізді орындаңыз.'),
    words: ['r_wash', 'r_dress', 'r_tidy', 'r_shoes', 'r_lesson', 'r_breakfast', 'r_play', 'r_cartoon', 'r_swing', 'r_draw', 'r_book', 'r_walk'],
  },
  {
    id: 'want', icon: 'bubble', layout: 'grid', cardId: 'SP02',
    title: L('Я хочу: карточки-просьбы', 'Мен қалаймын: өтініш карточкалары'),
    hint: L('Для холодильника и сумки', 'Тоңазытқыш пен сөмкеге'),
    howTo: L('Держите 4–6 самых нужных карточек под рукой. Когда ребёнок показал карточку — сразу дайте то, что он попросил, и назовите словом.', 'Ең керек 4–6 карточканы қол астында ұстаңыз. Бала карточканы көрсеткенде — сұрағанын бірден беріп, сөзбен атаңыз.'),
    words: ['want_drink', 'want_eat', 'want_play', 'want_toilet', 'want_hug', 'want_help', 'want_break', 'want_more', 'want_no'],
  },
  {
    id: 'emotions', icon: 'smile', layout: 'grid', cardId: 'EM04',
    title: L('Эмоции', 'Эмоциялар'),
    hint: L('Показать, как я себя чувствую', 'Қалай сезінетінімді көрсету'),
    howTo: L('Спрашивайте «Как ты сейчас?» и показывайте карточки. Называйте и свои чувства: «Я радуюсь».', '«Қазір қалайсың?» деп сұрап, карточкаларды көрсетіңіз. Өз сезімдеріңізді де атаңыз: «Мен қуаныштымын».'),
    words: ['happy', 'sad', 'angry', 'scared', 'calm'],
  },
  {
    id: 'calm', icon: 'hand', layout: 'grid',
    title: L('Что мне помогает', 'Маған не көмектеседі'),
    hint: L('Карточки для трудной минуты', 'Қиын сәтке арналған карточкалар'),
    howTo: L('Выберите вместе в спокойную минуту, что помогает. Когда трудно — предложите карточки, не уговаривайте словами.', 'Тыныш сәтте не көмектесетінін бірге таңдаңыз. Қиын кезде карточкаларды ұсыныңыз, сөзбен көндірмеңіз.'),
    words: ['help_headphones', 'help_hug', 'help_breath', 'help_corner', 'help_water', 'help_toy'],
  },
];

export const sheetById = (id: string): Sheet | undefined => SHEETS.find((s) => s.id === id);
export const sheetForCard = (cardId: string): Sheet | undefined => SHEETS.find((s) => s.cardId === cardId);
/** Все слова, которым можно поставить своё фото. */
export const PHOTO_WORDS: WordKey[] = [...new Set(SHEETS.flatMap((s) => s.words))];
