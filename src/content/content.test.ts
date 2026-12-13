import { CARDS } from './cards';
import { ENGINES } from '../engines';
import { LEX } from '../lexicon';
import { UI } from '../i18n';
import type { L10n } from '../types';

/** Собирает все переводимые строки из произвольного объекта. */
function collectL10n(x: unknown, out: L10n[] = []): L10n[] {
  if (!x || typeof x !== 'object') return out;
  const o = x as Record<string, unknown>;
  if (typeof o.ru === 'string' && 'kk' in o) out.push(o as unknown as L10n);
  for (const v of Object.values(o)) collectL10n(v, out);
  return out;
}

function collectWords(x: unknown, out: string[] = []): string[] {
  if (!x || typeof x !== 'object') return out;
  const o = x as Record<string, unknown>;
  if (typeof o.w === 'string') out.push(o.w);
  for (const v of Object.values(o)) collectWords(v, out);
  return out;
}

describe('каталог MVP', () => {
  it('40 карточек: 20 бесплатных и 20 платных, id уникальны', () => {
    expect(CARDS).toHaveLength(40);
    expect(CARDS.filter((c) => c.access === 'free')).toHaveLength(20);
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(40);
  });

  it('все 20 бесплатных карточек каталога входят в MVP', () => {
    const free = ['SR01', 'SR03', 'SR05', 'SR06', 'AT01', 'AT02', 'AT10', 'SP01', 'SP02', 'EM01', 'EM05', 'CG01', 'CG02', 'CG11', 'MT01', 'DL01', 'DL02', 'PR01', 'PR02', 'PR04'];
    for (const id of free) expect(CARDS.find((c) => c.id === id)?.access, id).toBe('free');
  });

  it('у каждой карточки есть движок и от 1 до 3 уровней', () => {
    for (const c of CARDS) {
      expect(ENGINES[c.engine], c.id).toBeTruthy();
      expect(c.levels.length, c.id).toBeGreaterThanOrEqual(1);
      expect(c.levels.length, c.id).toBeLessThanOrEqual(3);
    }
  });

  it('все тексты есть на русском и казахском', () => {
    for (const c of CARDS) {
      for (const s of collectL10n(c)) {
        expect(s.ru.trim(), `${c.id}: ${s.ru}`).not.toBe('');
        expect(s.kk.trim(), `${c.id} kk: ${s.ru}`).not.toBe('');
      }
    }
    for (const [k, s] of Object.entries(UI)) expect(s.kk.trim(), k).not.toBe('');
  });

  it('все картинки из словаря существуют', () => {
    for (const c of CARDS) for (const w of collectWords(c)) expect(LEX, `${c.id}: ${w}`).toHaveProperty(w);
  });

  it('у игр с выбором правильный ответ попадает в варианты', () => {
    for (const c of CARDS.filter((x) => x.engine === 'G03' || x.engine === 'G11')) {
      for (const lvl of c.levels as { rounds: { options: unknown[]; answer: number }[] }[]) {
        for (const r of lvl.rounds) {
          expect(r.answer, c.id).toBeGreaterThanOrEqual(0);
          expect(r.answer, c.id).toBeLessThan(r.options.length);
        }
      }
    }
  });

  it('в сортировке каждая карточка ведёт в существующую корзину', () => {
    for (const c of CARDS.filter((x) => x.engine === 'G01')) {
      for (const lvl of c.levels as { phases: { bins: { key: string }[]; items: { bin: string }[] }[] }[]) {
        for (const p of lvl.phases) {
          const keys = new Set(p.bins.map((b) => b.key));
          for (const it of p.items) expect(keys.has(it.bin), `${c.id}: ${it.bin}`).toBe(true);
        }
      }
    }
  });

  it('в поиске у каждого раунда есть хотя бы один ответ', () => {
    for (const c of CARDS.filter((x) => x.engine === 'G05')) {
      for (const lvl of c.levels as { rounds: { grid: { w?: string; shape?: string; color?: string }[]; target?: { w?: string; shape?: string; color?: string }; answers?: number[] }[] }[]) {
        for (const r of lvl.rounds) {
          const n = r.answers?.length ?? r.grid.filter((g) => r.target && g.w === r.target.w && g.shape === r.target.shape && g.color === r.target.color).length;
          expect(n, c.id).toBeGreaterThan(0);
        }
      }
    }
  });

  it('у материалов с риском есть предупреждение для родителя', () => {
    for (const id of ['SR05', 'SR13']) expect(CARDS.find((c) => c.id === id)?.safety, id).toBeTruthy();
  });
});
