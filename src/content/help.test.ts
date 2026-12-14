import { CARDS, cardById } from './cards';
import { COURSES } from './courses';
import { sheetById } from './printables';
import { SITUATIONS } from './situations';

describe('помощь родителю: контент', () => {
  it('всё про безопасность и здоровье — бесплатно, остальное в Plus', () => {
    expect(SITUATIONS.filter((s) => s.free).length).toBeGreaterThanOrEqual(5);
    for (const id of ['meltdown', 'hurts', 'runs', 'regress']) expect(SITUATIONS.find((s) => s.id === id)?.free).toBe(true);
    expect(SITUATIONS.some((s) => !s.free)).toBe(true);
  });

  it('у каждой ситуации заполнены оба языка и все разделы, ссылки ведут на существующие карточки и листы', () => {
    const ids = new Set<string>();
    for (const s of SITUATIONS) {
      expect(ids.has(s.id)).toBe(false);
      ids.add(s.id);
      for (const x of [s.title, s.specialist, ...s.now, ...s.avoid, ...s.later]) {
        expect(x.ru.trim()).not.toBe('');
        expect(x.kk.trim()).not.toBe('');
      }
      expect(s.now.length).toBeGreaterThan(0);
      for (const c of s.cards ?? []) expect(cardById(c)).toBeDefined();
      if (s.sheet) expect(sheetById(s.sheet)).toBeDefined();
    }
  });

  it('мини-курсы: 5–6 шагов, оба языка', () => {
    expect(COURSES.length).toBeGreaterThan(0);
    for (const c of COURSES) {
      expect(c.steps.length).toBeGreaterThanOrEqual(5);
      expect(c.steps.length).toBeLessThanOrEqual(6);
      for (const st of c.steps) for (const x of [st.title, st.text, st.task]) expect(x.kk.trim()).not.toBe('');
    }
    expect(CARDS.filter((c) => c.type === 'lesson' && c.access === 'free')).toHaveLength(3);
  });
});
