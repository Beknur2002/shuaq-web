import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { speak } from '../feedback';
import { LEX, type WordKey } from '../lexicon';
import { Emoji } from '../ui/Emoji';
import { Icon } from '../ui/Icon';
import type { L10n, Lang } from '../types';

/** Картинка в задании: эмодзи из словаря, произвольный эмодзи, цветная фигура или сцена с предлогом. */
export interface Visual {
  w?: WordKey;
  e?: string;
  /** Подпись под картинкой. */
  label?: L10n;
  /** Показывать силуэт (для «Найди тень»). */
  silhouette?: boolean;
  /** Цветная фигура вместо эмодзи. */
  shape?: 'circle' | 'square' | 'triangle' | 'star';
  color?: string;
  /** Относительный размер, 1 = обычный. */
  size?: number;
  /** Количество одинаковых картинок (для счёта). */
  count?: number;
  /** Сцена «мяч и коробка» для предлогов. */
  scene?: 'in' | 'on' | 'under' | 'behind';
}

export const emojiOf = (v: Visual): string => v.e ?? (v.w ? LEX[v.w].e : '');
export const nameOf = (v: Visual, lang: Lang): string =>
  v.label ? v.label[lang] : v.w ? LEX[v.w][lang] : '';
/** Ключ для сравнения картинок между собой. */
export const keyOf = (v: Visual): string =>
  [v.w, v.e, v.shape, v.color, v.scene, v.count, v.size].map((x) => x ?? '').join('|');

export function shuffle<T>(arr: T[], seed = Math.random()): T[] {
  const a = arr.slice();
  let s = Math.floor(seed * 2 ** 31) || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function Shape({ shape, color, px }: { shape: NonNullable<Visual['shape']>; color: string; px: number }) {
  const common = { width: px, height: px, display: 'block' } as CSSProperties;
  if (shape === 'circle') return <svg viewBox="0 0 10 10" style={common}><circle cx="5" cy="5" r="4.5" fill={color} /></svg>;
  if (shape === 'square') return <svg viewBox="0 0 10 10" style={common}><rect x="0.8" y="0.8" width="8.4" height="8.4" rx="1" fill={color} /></svg>;
  if (shape === 'triangle') return <svg viewBox="0 0 10 10" style={common}><path d="M5 0.6 9.6 9.2H0.4z" fill={color} /></svg>;
  return (
    <svg viewBox="0 0 10 10" style={common}>
      <path d="M5 .5l1.3 3 3.2.3-2.4 2.1.7 3.2L5 7.4 2.2 9.1l.7-3.2L.5 3.8l3.2-.3z" fill={color} />
    </svg>
  );
}

function Scene({ scene, px }: { scene: NonNullable<Visual['scene']>; px: number }) {
  const ball = LEX.ball.e;
  const box = LEX.box.e;
  const f = px * 0.62;
  const pos: Record<string, CSSProperties> = {
    on: { bottom: '58%', left: '50%', transform: 'translateX(-50%)' },
    in: { bottom: '22%', left: '50%', transform: 'translateX(-50%) scale(.7)', zIndex: 2, opacity: 0.95 },
    under: { bottom: '-6%', left: '50%', transform: 'translateX(-50%) scale(.75)' },
    behind: { bottom: '40%', left: '62%', zIndex: 0, opacity: 0.85 },
  };
  return (
    <div style={{ position: 'relative', width: px, height: px * 1.25 }}>
      <span style={{ position: 'absolute', bottom: '8%', left: '50%', transform: 'translateX(-50%)', fontSize: f, zIndex: 1, lineHeight: 1 }}><Emoji e={box} /></span>
      <span style={{ position: 'absolute', fontSize: f * 0.55, lineHeight: 1, ...pos[scene] }}><Emoji e={ball} /></span>
    </div>
  );
}

/** Отрисовка картинки задания. */
export function Pic({ v, px = 72, lang, showLabel }: { v: Visual; px?: number; lang?: Lang; showLabel?: boolean }) {
  const size = px * (v.size ?? 1);
  let body: ReactNode;
  if (v.scene) body = <Scene scene={v.scene} px={size} />;
  else if (v.shape) body = <Shape shape={v.shape} color={v.color ?? '#7FA7C9'} px={size * 0.8} />;
  else {
    const e = emojiOf(v);
    const n = v.count ?? 1;
    body = (
      <span
        className={v.silhouette ? 'silhouette' : undefined}
        style={{ fontSize: n > 1 ? size * 0.42 : size * 0.8, lineHeight: 1.05, display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', maxWidth: size * 1.6 }}
      >
        {Array.from({ length: n }, (_, i) => <Emoji key={i} e={e} />)}
      </span>
    );
  }
  return (
    <span className="pic">
      {body}
      {showLabel && lang && nameOf(v, lang) && <span className="pic-label">{nameOf(v, lang)}</span>}
    </span>
  );
}

/** Инструкция задания: текст + кнопка «послушать ещё раз». Озвучивается при появлении. */
export function Prompt({ text, lang }: { text: string; lang: Lang }) {
  useEffect(() => {
    const id = setTimeout(() => speak(text, lang), 250);
    return () => clearTimeout(id);
  }, [text, lang]);
  return (
    <div className="prompt">
      <span>{text}</span>
      <button className="icon-btn" aria-label={lang === 'kk' ? 'Тыңдау' : 'Послушать'} onClick={() => speak(text, lang)}><Icon name="sound" size={22} /></button>
    </div>
  );
}

/** Мягкая обратная связь: «ошибка» не наказывается, просто покачивание. */
export function useWiggle(): [string | null, (k: string) => void] {
  const [w, setW] = useState<string | null>(null);
  const trigger = (k: string) => {
    setW(k);
    setTimeout(() => setW(null), 450);
  };
  return [w, trigger];
}

export function Dots({ total, done }: { total: number; done: number }) {
  return (
    <div className="round-dots" aria-label={`${done}/${total}`}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < done ? 'on' : ''} />)}
    </div>
  );
}
