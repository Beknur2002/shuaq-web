// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { CARDS } from '../content/cards';
import { ENGINES } from './index';
import type { Lang } from '../types';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('каждая карточка отрисовывается на каждом уровне и языке', () => {
  for (const card of CARDS) {
    card.levels.forEach((config, level) => {
      for (const lang of ['ru', 'kk'] as Lang[]) {
        it(`${card.id} уровень ${level} ${lang}`, () => {
          const el = document.createElement('div');
          const root = createRoot(el);
          const Engine = ENGINES[card.engine];
          act(() => root.render(<Engine config={config} lang={lang} onDone={() => undefined} />));
          expect(el.textContent?.length ?? 0).toBeGreaterThan(0);
          // первая кнопка задания нажимается без ошибок
          const btn = el.querySelector('.engine button, .lesson button') as HTMLButtonElement | null;
          act(() => btn?.click());
          act(() => root.unmount());
        });
      }
    });
  }
});
