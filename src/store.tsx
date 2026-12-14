import { clearPhotos } from './photos';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { cardById } from './content/cards';
import { fx } from './feedback';
import { adaptLevel, isoDate, levelFor } from './program';
import { childLimit, effectiveAccess, type Access } from './access';
import type { AppState, ChildProfile, Lang, Settings, SessionLog } from './types';

const KEY = 'shuaq:v1';

export const defaultSettings = (uiLang: Lang = 'kk'): Settings => ({
  uiLang,
  sound: true,
  speech: true,
  reduceMotion: false,
  sessionLimitMin: 15,
  reminderTime: '18:30',
});

const empty = (): AppState => ({ consentAt: null, settings: defaultSettings(guessLang()), children: [], activeChildId: null });

function guessLang(): Lang {
  if (typeof navigator === 'undefined') return 'kk';
  return navigator.language?.toLowerCase().startsWith('ru') ? 'ru' : 'kk';
}

export function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const s = JSON.parse(raw) as AppState;
    return { ...empty(), ...s, settings: { ...defaultSettings(), ...s.settings } };
  } catch {
    return empty();
  }
}

interface Store {
  state: AppState;
  lang: Lang;
  child: ChildProfile | null;
  /** Действующий доступ (на бете у всех Plus). */
  access: Access;
  setSettings: (p: Partial<Settings>) => void;
  giveConsent: () => void;
  addChild: (c: Omit<ChildProfile, 'id' | 'levels' | 'log' | 'createdAt'>) => void;
  updateChild: (id: string, p: Partial<ChildProfile>) => void;
  setActiveChild: (id: string) => void;
  logSession: (s: Omit<SessionLog, 'date' | 'level'>) => void;
  wipe: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
    fx.sound = state.settings.sound;
    fx.speech = state.settings.speech;
    document.documentElement.lang = state.settings.uiLang === 'kk' ? 'kk' : 'ru';
    document.documentElement.classList.toggle('reduce-motion', state.settings.reduceMotion);
  }, [state]);

  const store = useMemo<Store>(() => {
    const child = state.children.find((c) => c.id === state.activeChildId) ?? state.children[0] ?? null;
    const patchChild = (id: string, f: (c: ChildProfile) => ChildProfile) =>
      setState((s) => ({ ...s, children: s.children.map((c) => (c.id === id ? f(c) : c)) }));
    const access = effectiveAccess(state.access);
    return {
      state,
      lang: state.settings.uiLang,
      child,
      access,
      setSettings: (p) => setState((s) => ({ ...s, settings: { ...s.settings, ...p } })),
      giveConsent: () => setState((s) => ({ ...s, consentAt: new Date().toISOString() })),
      addChild: (c) =>
        setState((s) => {
          if (s.children.length >= childLimit(effectiveAccess(s.access))) return s;
          const id = Math.random().toString(36).slice(2, 10);
          const nc: ChildProfile = { ...c, id, levels: {}, log: [], createdAt: new Date().toISOString() };
          return { ...s, children: [...s.children, nc], activeChildId: id };
        }),
      updateChild: (id, p) => patchChild(id, (c) => ({ ...c, ...p })),
      setActiveChild: (id) => setState((s) => ({ ...s, activeChildId: id })),
      logSession: (entry) => {
        if (!child) return;
        const card = cardById(entry.cardId);
        if (!card) return;
        patchChild(child.id, (c) => {
          const level = levelFor(c, card);
          const log = [...c.log, { ...entry, level, date: isoDate(new Date()) }].slice(-2000);
          const next = adaptLevel(card, level, log);
          return { ...c, log, levels: { ...c.levels, [card.id]: next } };
        });
      },
      wipe: () => {
        localStorage.removeItem(KEY);
        clearPhotos(); // свои фото тоже удаляются вместе со всеми данными
        setState(empty());
      },
    };
  }, [state]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}
