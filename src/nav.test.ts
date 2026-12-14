// @vitest-environment jsdom
import { createNav, HOME } from './nav';

const tick = () => new Promise((r) => setTimeout(r, 20));

describe('навигация', () => {
  let nav: ReturnType<typeof createNav>;
  beforeEach(() => {
    window.history.replaceState(null, '');
    nav = createNav(window);
  });
  afterEach(() => nav.dispose());

  it('«Назад» возвращает с карточки на вкладку', async () => {
    nav.tab('catalog');
    nav.go({ name: 'card', id: 'x', from: 'catalog' });
    window.history.back();
    await tick();
    expect(nav.get()).toEqual({ name: 'tab', tab: 'catalog' });
  });

  it('вкладки не копятся в истории: «Назад» ведёт на «Сегодня»', async () => {
    nav.tab('catalog');
    nav.tab('progress');
    nav.tab('profile');
    window.history.back();
    await tick();
    expect(nav.get()).toEqual(HOME);
  });

  it('в детском режиме «Назад» не выпускает', async () => {
    nav.go({ name: 'play', ids: ['a'], back: HOME });
    window.history.back();
    await tick();
    expect(nav.get().name).toBe('play');
  });

  it('выход взрослого из детского режима возвращает назад', async () => {
    nav.go({ name: 'play', ids: ['a'], back: HOME });
    nav.exitPlay();
    await tick();
    expect(nav.get()).toEqual(HOME);
  });

  it('после перезагрузки на занятии открывается экран, откуда начали', () => {
    nav.go({ name: 'play', ids: ['a'], back: { name: 'tab', tab: 'catalog' } });
    nav.dispose();
    nav = createNav(window);
    expect(nav.get()).toEqual({ name: 'tab', tab: 'catalog' });
  });
});
