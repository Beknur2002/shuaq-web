import { useSyncExternalStore } from 'react';
import type { WordKey } from './lexicon';

/**
 * Свои фото вместо картинок словаря (Plus): «наша зубная щётка», «наша кухня».
 * Хранятся только на этом устройстве, отдельно от данных ребёнка, сжатыми до 320×320.
 * Добавлять и менять фото можно с Plus; уже добавленные фото остаются и после окончания Plus,
 * чтобы у ребёнка не менялось привычное расписание.
 */
const KEY = 'shuaq:photos:v1';
export const PHOTO_SIZE = 320;

type Photos = Partial<Record<WordKey, string>>;
let cache: Photos | null = null;
const listeners = new Set<() => void>();

function read(): Photos {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Photos; } catch { cache = {}; }
  return cache;
}

function write(next: Photos): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return false; // нет места на устройстве
  }
  cache = next;
  listeners.forEach((l) => l());
  return true;
}

export const getPhotos = (): Photos => read();
export const getPhoto = (w: WordKey): string | undefined => read()[w];
/** false — не хватило места, фото не сохранено. */
export const setPhoto = (w: WordKey, dataUrl: string): boolean => write({ ...read(), [w]: dataUrl });
export const removePhoto = (w: WordKey): void => { const { [w]: _, ...rest } = read(); write(rest); };
export const clearPhotos = (): void => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } cache = {}; listeners.forEach((l) => l()); };
/** Для тестов: сбросить кэш, чтобы перечитать хранилище. */
export const _resetPhotoCache = () => { cache = null; };

const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
export const usePhotos = (): Photos => useSyncExternalStore(subscribe, read);

/** Квадратная обрезка по центру и сжатие в JPEG: ~20–40 КБ на фото. */
export async function fileToPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, fail) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = fail;
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas');
    c.width = c.height = PHOTO_SIZE;
    c.getContext('2d')!.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
    return c.toDataURL('image/jpeg', 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}
