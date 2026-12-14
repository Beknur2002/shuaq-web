// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { _resetPhotoCache, clearPhotos, getPhoto, removePhoto, setPhoto } from './photos';
import { PHOTO_WORDS, SHEETS, sheetForCard } from './content/printables';
import { cardById } from './content/cards';
import { LEX } from './lexicon';
import { Pic } from './ui/Pic';
import { emojiSrc } from './ui/Emoji';

const IMG = 'data:image/jpeg;base64,AAAA';

describe('свои фото', () => {
  beforeEach(() => { localStorage.clear(); _resetPhotoCache(); });

  it('сохраняет, читает после перезапуска и убирает фото', () => {
    expect(setPhoto('r_wash', IMG)).toBe(true);
    _resetPhotoCache();
    expect(getPhoto('r_wash')).toBe(IMG);
    removePhoto('r_wash');
    expect(getPhoto('r_wash')).toBeUndefined();
  });

  it('если на устройстве нет места — возвращает false и ничего не ломает', () => {
    setPhoto('r_wash', IMG);
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    expect(setPhoto('r_dress', IMG)).toBe(false);
    spy.mockRestore();
    expect(getPhoto('r_dress')).toBeUndefined();
    expect(getPhoto('r_wash')).toBe(IMG);
  });

  it('картинка слова: фото, если есть, иначе картинка Fluent; обновляется сразу', () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement('div');
    const root = createRoot(container);
    act(() => root.render(<Pic w="r_wash" />));
    expect(container.querySelector('img.emj')?.getAttribute('src')).toBe(emojiSrc(LEX.r_wash.e));
    act(() => { setPhoto('r_wash', IMG); }); // без перерисовки снаружи — подписка обновляет сама
    expect(container.querySelector('img.photo')?.getAttribute('src')).toBe(IMG);
    act(() => clearPhotos());
    expect(container.querySelector('img.photo')).toBeNull();
    expect(container.querySelector('img.emj')).not.toBeNull();
    act(() => root.unmount());
  });
});

describe('распечатки', () => {
  it('слова листов есть в словаре, без повторов в списке фото', () => {
    for (const s of SHEETS) for (const w of s.words) expect(LEX[w]).toBeDefined();
    expect(new Set(PHOTO_WORDS).size).toBe(PHOTO_WORDS.length);
  });

  it('лист карточки содержит все слова этой карточки', () => {
    for (const s of SHEETS.filter((x) => x.cardId)) {
      const card = cardById(s.cardId!)!;
      expect(card).toBeDefined();
      expect(sheetForCard(card.id)).toBe(s);
      const cfg = card.levels[0] as { items?: string[]; first?: string[]; then?: string[] };
      const used = [...(cfg.items ?? []), ...(cfg.first ?? []), ...(cfg.then ?? [])];
      for (const w of used) expect(s.words).toContain(w);
    }
  });
});
