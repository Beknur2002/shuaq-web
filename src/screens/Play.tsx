import { useEffect, useRef, useState } from 'react';
import { cardById } from '../content/cards';
import { ENGINES } from '../engines';
import { Breath } from '../engines/motion';
import { chime, stopSpeech } from '../feedback';
import { t } from '../i18n';
import { levelFor } from '../program';
import { useStore } from '../store';
import type { Result } from '../types';
import { Icon } from '../ui/Icon';
import { Mark } from '../ui/kit';

/** Кнопка, которую нужно удерживать 3 секунды: ребёнок случайно не выйдет из занятия. */
export function HoldButton({ label, short, hint, onHold, ms = 3000 }: { label: string; short?: string; hint: string; onHold: () => void; ms?: number }) {
  const [p, setP] = useState(0);
  const timer = useRef<number | null>(null);
  const start = () => {
    if (timer.current) return; // второй палец не запускает второй отсчёт
    const t0 = Date.now();
    timer.current = window.setInterval(() => {
      const v = (Date.now() - t0) / ms;
      setP(Math.min(1, v));
      if (v >= 1) {
        stop();
        onHold();
      }
    }, 50);
  };
  const stop = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    setP(0);
  };
  useEffect(() => stop, []);
  // На телефоне палец «захватывает» кнопку: долгое нажатие не превращается в прокрутку и не сбрасывает отсчёт.
  // Уход курсора с кнопки отменяет удержание только для мыши.
  return (
    <button
      className="hold-btn"
      onPointerDown={(e) => {
        try {
          e.currentTarget.setPointerCapture?.(e.pointerId);
        } catch {
          // захват недоступен — удержание всё равно работает
        }
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={(e) => e.pointerType === 'mouse' && stop()}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={label}
    >
      <span className="hold-fill" style={{ width: `${p * 100}%` }} />
      <span className="hold-text"><Icon name="lock" size={16} />{p > 0 ? hint : short ?? label}</span>
    </button>
  );
}

type Phase = 'play' | 'praise' | 'calm' | 'limit' | 'end';

export function Play({ ids, onExit }: { ids: string[]; onExit: () => void }) {
  const { lang, child, state, logSession } = useStore();
  const childLang = child?.childLang ?? lang;
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('play');
  const [runKey, setRunKey] = useState(0);
  const startedAt = useRef(Date.now());
  const limitMs = state.settings.sessionLimitMin * 60000;

  const card = cardById(ids[idx]);
  const level = card && child ? levelFor(child, card) : 0;

  useEffect(() => {
    const id = setInterval(() => {
      if (Date.now() - startedAt.current > limitMs) setPhase((p) => (p === 'play' || p === 'praise' ? 'limit' : p));
    }, 5000);
    return () => clearInterval(id);
  }, [limitMs]);

  useEffect(() => () => stopSpeech(), []);

  const next = () => {
    if (idx + 1 >= ids.length) setPhase('end');
    else {
      setIdx(idx + 1);
      setRunKey((k) => k + 1);
      setPhase('play');
    }
  };

  const done = (r: Result) => {
    if (!card) return;
    logSession({ cardId: card.id, correct: r.correct, total: r.total });
    chime();
    setPhase('praise');
    setTimeout(next, 1600);
  };

  const stopEarly = () => {
    if (card && phase !== 'end') logSession({ cardId: card.id, correct: 0, total: 1, stoppedEarly: true });
    onExit();
  };

  // пустое занятие (например, все карточки закрыты) — не оставляем ребёнка на пустом экране
  if (!card)
    return (
      <div className="play">
        <div className="play-body"><div className="calm"><Mark size={96} /><button className="btn primary big" onClick={onExit}>{t(lang, 'finish')}</button></div></div>
      </div>
    );
  const Engine = ENGINES[card.engine];

  return (
    <div className="play">
      <header className="play-top">
        <HoldButton label={t(lang, 'parentExit')} short={t(lang, 'exitShort')} hint={t(lang, 'holdToExit')} onHold={stopEarly} />
        <span className="play-progress" aria-label={`${idx + 1} / ${ids.length}`}>{ids.map((_, k) => <i key={k} className={k < idx ? 'on' : k === idx ? 'cur' : ''} />)}</span>
        {phase === 'play' && <button className="hard-btn" onClick={() => setPhase('calm')}><Icon name="hand" size={22} />{t(childLang, 'hard')}</button>}
      </header>

      <div className="play-body">
        {phase === 'play' && (
          <>
            <h2 className="play-title">{card.title[childLang]}</h2>
            <Engine key={`${card.id}-${runKey}`} config={card.levels[level]} lang={childLang} onDone={done} />
          </>
        )}

        {phase === 'praise' && (
          <div className="praise"><Mark size={96} /><h2>{t(childLang, 'wellDone')}</h2></div>
        )}

        {phase === 'calm' && (
          <div className="calm">
            <h2>{t(childLang, 'calmTitle')}</h2>
            <Breath config={{ mode: 'ball', cycles: 3, inhale: 4, exhale: 5 }} lang={childLang} onDone={() => undefined} />
            <div className="row">
              <button className="btn" onClick={() => { setRunKey((k) => k + 1); setPhase('play'); }}>{t(childLang, 'continue')}</button>
              <button className="btn primary" onClick={stopEarly}>{t(childLang, 'finish')}</button>
            </div>
          </div>
        )}

        {phase === 'limit' && (
          <div className="calm">
            <span className="big-e">🌿</span>
            <h2>{t(childLang, 'limitTitle')}</h2>
            <p>{t(childLang, 'limitText')}</p>
            <button className="btn primary" onClick={onExit}>{t(childLang, 'finish')}</button>
          </div>
        )}

        {phase === 'end' && (
          <div className="calm">
            <Mark size={96} />
            <h2>{t(childLang, 'wellDone')}</h2>
            <p>{card.transfer?.[lang]}</p>
            <button className="btn primary big" onClick={onExit}>{t(lang, 'finish')}</button>
          </div>
        )}
      </div>
    </div>
  );
}
