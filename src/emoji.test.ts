import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { EMOJI_FILES } from './emojiFiles';
import { emojiKey } from './ui/Emoji';

const RE = /\p{Extended_Pictographic}(?:️|⃣|[\u{1F3FB}-\u{1F3FF}]|‍\p{Extended_Pictographic}️?)*/gu;
// эмодзи только в интерфейсе для взрослых — текстом допустимы
const TEXT_OK = new Set(['🚀', '✨']);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? sources(p) : /\.tsx?$/.test(f) && !f.includes('.test.') ? [p] : [];
  });
}

describe('картинки Fluent Emoji', () => {
  it('у каждого эмодзи из карточек и движков есть скачанная картинка', () => {
    const missing = new Set<string>();
    for (const f of sources('src')) for (const m of readFileSync(f, 'utf8').matchAll(RE)) {
      const k = emojiKey(m[0]);
      if (!TEXT_OK.has(k) && !EMOJI_FILES[k]) missing.add(`${k} (${f})`);
    }
    expect([...missing]).toEqual([]);
  });

  it('файлы лежат в public/emoji и есть в списке для офлайн-кэша', () => {
    const list: string[] = JSON.parse(readFileSync('public/emoji/list.json', 'utf8'));
    for (const f of Object.values(EMOJI_FILES)) {
      expect(existsSync(join('public/emoji', f))).toBe(true);
      expect(list).toContain(f);
    }
  });
});
