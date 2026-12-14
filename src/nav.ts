import type { SheetId } from './content/printables';
import { useEffect, useState, useSyncExternalStore } from 'react';

export type Tab = 'today' | 'catalog' | 'progress' | 'profile';
export type Route =
  | { name: 'tab'; tab: Tab }
  | { name: 'card'; id: string; from: Tab }
  | { name: 'play'; ids: string[]; back: Route }
  | { name: 'addChild' }
  | { name: 'editChild' }
  | { name: 'plus' }
  | { name: 'program' }
  | { name: 'report' }
  | { name: 'tools' }
  | { name: 'print'; sheet: SheetId }
  | { name: 'help' }
  | { name: 'situation'; id: string }
  | { name: 'course'; id: string };

export const HOME: Route = { name: 'tab', tab: 'today' };

interface Entry { route: Route; depth: number }

/**
 * Навигация поверх истории браузера: системная кнопка «Назад» работает как в приложении.
 * В детском режиме (play) «Назад» перехватывается: выйти можно только удержанием кнопки для взрослого.
 */
export function createNav(win: Window = window) {
  const read = (): Entry | null => {
    const s = win.history.state as { shuaq?: Entry } | null;
    return s?.shuaq ?? null;
  };
  let cur: Entry = read() ?? { route: HOME, depth: 0 };
  // после перезагрузки в детский режим не возвращаемся
  if (cur.route.name === 'play') cur = { route: cur.route.back, depth: cur.depth };
  win.history.replaceState({ shuaq: cur }, '');

  const subs = new Set<() => void>();
  const emit = () => subs.forEach((f) => f());
  let leavingPlay = false;

  const push = (route: Route) => {
    cur = { route, depth: cur.depth + 1 };
    win.history.pushState({ shuaq: cur }, '');
    emit();
  };
  const replace = (route: Route) => {
    cur = { route, depth: cur.depth };
    win.history.replaceState({ shuaq: cur }, '');
    emit();
  };

  const onPop = () => {
    const next = read();
    if (cur.route.name === 'play' && !leavingPlay) {
      // ребёнок нажал «Назад» — остаёмся в занятии
      win.history.pushState({ shuaq: cur }, '');
      return;
    }
    leavingPlay = false;
    cur = next ?? { route: HOME, depth: 0 };
    if (cur.route.name === 'play') cur = { route: cur.route.back, depth: cur.depth };
    emit();
  };
  let attached = false;
  const attach = () => {
    if (!attached) win.addEventListener('popstate', onPop);
    attached = true;
  };
  attach();

  return {
    get: () => cur.route,
    subscribe: (f: () => void) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    go: push,
    replace,
    /** Переход по нижнему меню: «Назад» с любой вкладки ведёт на «Сегодня», а не перебирает вкладки. */
    tab: (tab: Tab) => {
      const r = cur.route;
      if (r.name === 'tab' && r.tab === tab) return;
      if (r.name === 'tab' && r.tab !== 'today') {
        if (tab === 'today' && cur.depth > 0) win.history.back();
        else replace({ name: 'tab', tab });
      } else push({ name: 'tab', tab });
    },
    back: () => {
      if (cur.depth > 0) win.history.back();
      else replace(HOME);
    },
    /** Выход из детского режима (только после удержания кнопки). */
    exitPlay: () => {
      if (cur.route.name !== 'play') return;
      if (cur.depth > 0) {
        leavingPlay = true;
        win.history.back();
      } else replace(cur.route.back);
    },
    attach,
    dispose: () => {
      win.removeEventListener('popstate', onPop);
      attached = false;
    },
  };
}

export type Nav = ReturnType<typeof createNav>;

export function useNav(): Nav & { route: Route } {
  const [nav] = useState(() => createNav());
  // attach в эффекте: после горячей перезагрузки React заново выполняет эффекты, и подписка восстанавливается
  useEffect(() => {
    nav.attach();
    return nav.dispose;
  }, [nav]);
  const route = useSyncExternalStore(nav.subscribe, nav.get);
  return { ...nav, route };
}
