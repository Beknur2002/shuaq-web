import { t } from '../i18n';
import type { Lang } from '../types';

/**
 * Ежедневное напоминание без сервера: файл календаря (.ics) с повтором каждый день.
 * Телефон добавит событие в свой календарь и сам напомнит.
 */
export function buildIcs(lang: Lang, time: string, now = new Date()): string {
  const [hh, mm] = time.split(':').map((x) => x.padStart(2, '0'));
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const start = `${y}${m}${d}T${hh}${mm}00`;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const url = typeof location !== 'undefined' ? location.origin + import.meta.env.BASE_URL : '';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shuaq//Reminder//KK',
    'BEGIN:VEVENT',
    `UID:shuaq-daily-${stamp}@shuaq`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    'DURATION:PT15M',
    'RRULE:FREQ=DAILY',
    `SUMMARY:${t(lang, 'calendarEvent')}`,
    `DESCRIPTION:${url}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${t(lang, 'calendarEvent')}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadReminder(lang: Lang, time: string) {
  const blob = new Blob([buildIcs(lang, time)], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'shuaq-reminder.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
