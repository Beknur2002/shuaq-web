// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { HoldButton } from './Play';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fire = (el: Element, type: string, pointerType = 'touch') => {
  // React собирает onPointerLeave из pointerout с relatedTarget вне кнопки
  const leave = type === 'pointerleave';
  const e = new MouseEvent(leave ? 'pointerout' : type, { bubbles: true, relatedTarget: leave ? document.body : null });
  Object.defineProperty(e, 'pointerType', { value: pointerType });
  Object.defineProperty(e, 'pointerId', { value: 1 });
  act(() => { el.dispatchEvent(e); });
};

describe('кнопка выхода с удержанием', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function mount() {
    const onHold = vi.fn();
    const el = document.createElement('div');
    document.body.appendChild(el);
    const root = createRoot(el);
    act(() => root.render(<HoldButton label="Выход для взрослого" hint="Удерживайте" onHold={onHold} />));
    return { btn: el.querySelector('button')!, onHold };
  }

  it('палец на телефоне: уход «с кнопки» не сбрасывает удержание', () => {
    const { btn, onHold } = mount();
    fire(btn, 'pointerdown');
    fire(btn, 'pointerleave', 'touch');
    act(() => { vi.advanceTimersByTime(3200); });
    expect(onHold).toHaveBeenCalledTimes(1);
  });

  it('мышь ушла с кнопки — выхода нет', () => {
    const { btn, onHold } = mount();
    fire(btn, 'pointerdown', 'mouse');
    fire(btn, 'pointerleave', 'mouse');
    act(() => { vi.advanceTimersByTime(3200); });
    expect(onHold).not.toHaveBeenCalled();
  });

  it('отпустили раньше 3 секунд — выхода нет', () => {
    const { btn, onHold } = mount();
    fire(btn, 'pointerdown');
    act(() => { vi.advanceTimersByTime(1500); });
    fire(btn, 'pointerup');
    act(() => { vi.advanceTimersByTime(3000); });
    expect(onHold).not.toHaveBeenCalled();
  });

  it('второй палец не запускает второй отсчёт (выход срабатывает один раз)', () => {
    const { btn, onHold } = mount();
    fire(btn, 'pointerdown');
    fire(btn, 'pointerdown');
    act(() => { vi.advanceTimersByTime(3200); });
    expect(onHold).toHaveBeenCalledTimes(1);
  });
});
