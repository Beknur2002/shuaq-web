import { EMOJI_FILES } from '../emojiFiles';

const BASE: string = import.meta.env?.BASE_URL ?? '/';
export const emojiKey = (e: string) => e.replace(/️/g, '');
export const emojiSrc = (e: string): string | undefined => {
  const f = EMOJI_FILES[emojiKey(e)];
  return f ? `${BASE}emoji/${f}` : undefined;
};

/** Картинка вместо системного эмодзи. Размер — 1em, то есть берётся из font-size родителя. Неизвестный символ остаётся текстом. */
export function Emoji({ e, className }: { e: string; className?: string }) {
  const src = emojiSrc(e);
  if (!src) return <span className={className}>{e}</span>;
  return <img className={`emj ${className ?? ''}`} src={src} alt="" draggable={false} />;
}
