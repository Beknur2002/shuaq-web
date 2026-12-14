import { useEffect, useRef, useState } from 'react';
import { chime, speak } from '../feedback';
import { t } from '../i18n';
import { LEX, type WordKey } from '../lexicon';
import type { EngineProps, L10n } from '../types';
import { Dots, Prompt } from './common';
import { Pic } from '../ui/Pic';
import { Emoji } from '../ui/Emoji';
import { Icon } from '../ui/Icon';

/* ───────────── T01 Коммуникатор ───────────── */

export interface CommConfig {
  prompt: L10n;
  items: WordKey[];
}

export function Communicator({ config, lang, onDone }: EngineProps<CommConfig>) {
  const [sel, setSel] = useState<WordKey | null>(null);
  const used = useRef(0);
  return (
    <div className="engine">
      <Prompt text={config.prompt[lang]} lang={lang} />
      {sel && (
        <div className="comm-big" onClick={() => speak(LEX[sel][lang], lang)}>
          <Pic w={sel} />
          <strong>{LEX[sel][lang]}</strong>
        </div>
      )}
      <div className={`comm-grid n${config.items.length}`}>
        {config.items.map((w) => (
          <button
            key={w}
            className={`comm-cell ${sel === w ? 'sel' : ''}`}
            onClick={() => {
              setSel(w);
              used.current++;
              speak(LEX[w][lang], lang);
            }}
          >
            <Pic w={w} className="comm-e" />
            <span className="comm-t">{LEX[w][lang]}</span>
          </button>
        ))}
      </div>
      <button className="btn" onClick={() => onDone({ correct: Math.min(used.current, 1), total: 1 })}>{t(lang, 'done')}</button>
    </div>
  );
}

/* ───────────── T02 Социальная история ───────────── */

export interface StoryConfig {
  pages: { e: string; text: L10n }[];
}

export function Story({ config, lang, onDone }: EngineProps<StoryConfig>) {
  const [i, setI] = useState(0);
  const p = config.pages[i];
  useEffect(() => {
    const id = setTimeout(() => speak(p.text[lang], lang), 300);
    return () => clearTimeout(id);
  }, [i, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="engine story">
      <Dots total={config.pages.length} done={i + 1} />
      <div className="story-pic" key={i}><Emoji e={p.e} /></div>
      <p className="story-text">{p.text[lang]}</p>
      <div className="row">
        {i > 0 && <button className="btn" onClick={() => setI(i - 1)}>←</button>}
        <button className="icon-btn" aria-label={lang === 'kk' ? 'Тыңдау' : 'Послушать'} onClick={() => speak(p.text[lang], lang)}><Icon name="sound" size={22} /></button>
        {i + 1 < config.pages.length
          ? <button className="btn primary" onClick={() => setI(i + 1)}>→</button>
          : <button className="btn primary" onClick={() => onDone({ correct: 1, total: 1 })}>{t(lang, 'done')}</button>}
      </div>
    </div>
  );
}

/* ───────────── T03 Расписание, «сначала → потом», таймер, шаги ───────────── */

export type ScheduleConfig =
  | { mode: 'schedule'; prompt: L10n; items: WordKey[] }
  | { mode: 'firstthen'; prompt: L10n; first: WordKey[]; then: WordKey[] }
  | { mode: 'timer'; prompt: L10n; minutes: number[] }
  | { mode: 'steps'; prompt: L10n; steps: { e: string; text: L10n }[]; timerSec?: number };

function VisualTimer({ total, left }: { total: number; left: number }) {
  const frac = total ? left / total : 0;
  const a = frac * Math.PI * 2;
  const x = 50 + 45 * Math.sin(a);
  const y = 50 - 45 * Math.cos(a);
  const large = frac > 0.5 ? 1 : 0;
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, '0');
  return (
    <div className="vtimer">
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="46" fill="var(--paper)" stroke="var(--line)" />
        {frac >= 1 ? <circle cx="50" cy="50" r="45" fill="var(--timer)" />
          : frac > 0 && <path d={`M50 50L50 5A45 45 0 ${large} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z`} fill="var(--timer)" />}
      </svg>
      <span className="vtimer-n">{mm}:{ss}</span>
    </div>
  );
}

function useCountdown() {
  const [left, setLeft] = useState(0);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => {
      setLeft((l) => l - 1);
      if (left === 1) chime();
    }, 1000);
    return () => clearTimeout(id);
  }, [left]);
  return { left, total, start: (s: number) => { setTotal(s); setLeft(s); }, running: left > 0 };
}

export function Schedule({ config, lang, onDone }: EngineProps<ScheduleConfig>) {
  const [checked, setChecked] = useState<number[]>([]);
  const [first, setFirst] = useState<WordKey | null>(null);
  const [then, setThen] = useState<WordKey | null>(null);
  const [firstDone, setFirstDone] = useState(false);
  const [step, setStep] = useState(0);
  const timer = useCountdown();

  if (config.mode === 'schedule')
    return (
      <div className="engine">
        <Prompt text={config.prompt[lang]} lang={lang} />
        <ol className="sched">
          {config.items.map((w, k) => (
            <li key={w} className={checked.includes(k) ? 'done' : ''} onClick={() => {
              const c = checked.includes(k) ? checked.filter((x) => x !== k) : [...checked, k];
              if (!checked.includes(k)) chime();
              setChecked(c);
            }}>
              <Pic w={w} className="sched-e" />
              <span>{LEX[w][lang]}</span>
              <span className="check">{checked.includes(k) ? '✓' : ''}</span>
            </li>
          ))}
        </ol>
        <button className="btn primary" onClick={() => onDone({ correct: checked.length, total: config.items.length })}>{t(lang, 'done')}</button>
      </div>
    );

  if (config.mode === 'firstthen') {
    const pickRow = (list: WordKey[], cur: WordKey | null, set: (w: WordKey) => void) => (
      <div className="pick-row">
        {list.map((w) => (
          <button key={w} className={`chip ${cur === w ? 'sel' : ''}`} onClick={() => set(w)}><Pic w={w} /> {LEX[w][lang]}</button>
        ))}
      </div>
    );
    return (
      <div className="engine">
        <Prompt text={config.prompt[lang]} lang={lang} />
        <div className="ft">
          <div className={`ft-box ${firstDone ? 'done' : ''}`}>
            <small>{lang === 'kk' ? 'Алдымен' : 'Сначала'}</small>
            {first ? <Pic w={first} className="ft-e" /> : <Emoji e="❔" className="ft-e" />}
            <span>{first ? LEX[first][lang] : ''}</span>
          </div>
          <span className="ft-arrow">→</span>
          <div className="ft-box">
            <small>{lang === 'kk' ? 'Содан кейін' : 'Потом'}</small>
            {then ? <Pic w={then} className="ft-e" /> : <Emoji e="❔" className="ft-e" />}
            <span>{then ? LEX[then][lang] : ''}</span>
          </div>
        </div>
        {!first || !then ? (
          <>
            {pickRow(config.first, first, setFirst)}
            {pickRow(config.then, then, setThen)}
          </>
        ) : !firstDone ? (
          <button className="btn primary big" onClick={() => { chime(); setFirstDone(true); speak(LEX[then][lang], lang); }}>✓ {LEX[first][lang]}</button>
        ) : (
          <button className="btn primary" onClick={() => onDone({ correct: 1, total: 1 })}>{t(lang, 'done')}</button>
        )}
      </div>
    );
  }

  if (config.mode === 'timer')
    return (
      <div className="engine">
        <Prompt text={config.prompt[lang]} lang={lang} />
        <VisualTimer total={timer.total || 60} left={timer.running ? timer.left : timer.total ? 0 : 60} />
        {!timer.running && (
          <div className="pick-row">
            {config.minutes.map((m) => (
              <button key={m} className="chip" onClick={() => timer.start(m * 60)}>{m} {t(lang, 'minutes')}</button>
            ))}
          </div>
        )}
        <button className="btn" onClick={() => onDone({ correct: 1, total: 1 })}>{t(lang, 'done')}</button>
      </div>
    );

  const s = config.steps[step];
  return (
    <div className="engine">
      <Prompt text={config.prompt[lang]} lang={lang} />
      <Dots total={config.steps.length} done={step} />
      <div className="step-card" key={step}>
        <Emoji e={s.e} className="step-e" />
        <p>{s.text[lang]}</p>
      </div>
      {config.timerSec && step === config.steps.length - 1 && (
        <>
          <VisualTimer total={config.timerSec} left={timer.running ? timer.left : timer.total ? 0 : config.timerSec} />
          {!timer.running && !timer.total && <button className="btn" onClick={() => timer.start(config.timerSec!)}>▶</button>}
        </>
      )}
      <div className="row">
        <button className="icon-btn" aria-label={lang === 'kk' ? 'Тыңдау' : 'Послушать'} onClick={() => speak(s.text[lang], lang)}><Icon name="sound" size={22} /></button>
        {step + 1 < config.steps.length
          ? <button className="btn primary" onClick={() => { chime(); setStep(step + 1); }}>✓</button>
          : <button className="btn primary" onClick={() => onDone({ correct: 1, total: 1 })}>{t(lang, 'done')}</button>}
      </div>
    </div>
  );
}

/* ───────────── T04 Задание в жизни (ДЕЛО) ───────────── */

export interface TaskConfig {
  intro: L10n;
  steps: { e: string; text: L10n }[];
  timerSec?: number;
}

export function Task({ config, lang, onDone }: EngineProps<TaskConfig>) {
  const [done, setDone] = useState<number[]>([]);
  const [rate, setRate] = useState(false);
  const timer = useCountdown();
  if (rate)
    return (
      <div className="engine">
        <h3>{t(lang, 'howWasIt')}</h3>
        <div className="pick-row">
          <button className="chip big" onClick={() => onDone({ correct: 3, total: 3 })}>😊 {t(lang, 'wentWell')}</button>
          <button className="chip big" onClick={() => onDone({ correct: 2, total: 3 })}>😐 {t(lang, 'wentOk')}</button>
          <button className="chip big" onClick={() => onDone({ correct: 1, total: 3 })}>😣 {t(lang, 'wentHard')}</button>
        </div>
      </div>
    );
  return (
    <div className="engine">
      <Prompt text={config.intro[lang]} lang={lang} />
      <ol className="sched">
        {config.steps.map((s, k) => (
          <li key={k} className={done.includes(k) ? 'done' : ''} onClick={() => {
            if (!done.includes(k)) chime();
            setDone(done.includes(k) ? done.filter((x) => x !== k) : [...done, k]);
          }}>
            <Emoji e={s.e} className="sched-e" />
            <span>{s.text[lang]}</span>
            <span className="check">{done.includes(k) ? '✓' : ''}</span>
          </li>
        ))}
      </ol>
      {config.timerSec && (
        <div className="row">
          <VisualTimer total={config.timerSec} left={timer.running ? timer.left : timer.total ? 0 : config.timerSec} />
          {!timer.running && <button className="btn" onClick={() => timer.start(config.timerSec!)}>▶</button>}
        </div>
      )}
      <button className="btn primary" onClick={() => setRate(true)}>{t(lang, 'weDidIt')}</button>
    </div>
  );
}

/* ───────────── T05 Урок для родителя ───────────── */

export interface LessonConfig {
  sections: { h: L10n; p: L10n }[];
  practice: L10n;
}

export function Lesson({ config, lang, onDone }: EngineProps<LessonConfig>) {
  return (
    <div className="lesson">
      {config.sections.map((s, k) => (
        <section key={k}>
          <h3>{s.h[lang]}</h3>
          {s.p[lang].split('\n').map((para, j) => <p key={j}>{para}</p>)}
        </section>
      ))}
      <section className="practice">
        <h3>{lang === 'kk' ? 'Осы аптаның тәжірибесі' : 'Практика на эту неделю'}</h3>
        <p>{config.practice[lang]}</p>
      </section>
      <button className="btn primary" onClick={() => onDone({ correct: 1, total: 1 })}>{t(lang, 'done')}</button>
    </div>
  );
}

/* ───────────── T06 Чек-ин и опросники ───────────── */

export type CheckinConfig =
  | { mode: 'pick'; prompt: L10n; options: { e: string; label: L10n; advice: L10n; color?: string }[] }
  | { mode: 'profile'; questions: { q: L10n; dir: 'seek' | 'avoid'; sense: 'sound' | 'touch' | 'move' | 'light' }[] };

export interface ProfileResult {
  avoid: string[];
  seek: string[];
}

const SENSE_NAMES: Record<string, L10n> = {
  sound: { ru: 'звуки', kk: 'дыбыстар' },
  touch: { ru: 'прикосновения', kk: 'жанасу' },
  move: { ru: 'движение', kk: 'қозғалыс' },
  light: { ru: 'свет и яркие картинки', kk: 'жарық пен жарқын суреттер' },
};

export function Checkin({ config, lang, onDone }: EngineProps<CheckinConfig>) {
  const [picked, setPicked] = useState<number | null>(null);
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);

  if (config.mode === 'pick') {
    const o = picked !== null ? config.options[picked] : null;
    return (
      <div className="engine">
        <Prompt text={config.prompt[lang]} lang={lang} />
        <div className="options">
          {config.options.map((op, k) => (
            <button key={k} className={`option mood ${picked === k ? 'sel' : ''}`} style={op.color ? { background: op.color } : undefined}
              onClick={() => { setPicked(k); speak(op.label[lang], lang); }}>
              <Emoji e={op.e} className="mood-e" />
              <span className="pic-label">{op.label[lang]}</span>
            </button>
          ))}
        </div>
        {o && (
          <div className="advice">
            <p>{o.advice[lang]}</p>
            <button className="btn primary" onClick={() => onDone({ correct: 1, total: 1 })}>{t(lang, 'done')}</button>
          </div>
        )}
      </div>
    );
  }

  const qs = config.questions;
  if (qi >= qs.length) {
    const score: Record<string, { seek: number; avoid: number }> = {};
    qs.forEach((q, k) => {
      score[q.sense] ??= { seek: 0, avoid: 0 };
      score[q.sense][q.dir] += answers[k] ?? 0;
    });
    const avoid = Object.entries(score).filter(([, s]) => s.avoid >= 3).map(([k]) => k);
    const seek = Object.entries(score).filter(([, s]) => s.seek >= 3).map(([k]) => k);
    const list = (ks: string[]) => ks.map((k) => SENSE_NAMES[k][lang]).join(', ');
    return (
      <div className="lesson">
        <h3>{lang === 'kk' ? 'Нәтиже (диагноз емес)' : 'Результат (это не диагноз)'}</h3>
        {avoid.length > 0 && <p>{lang === 'kk' ? 'Бала мынадан қашуы мүмкін: ' : 'Ребёнок, похоже, избегает: '}<b>{list(avoid)}</b>. {lang === 'kk' ? '«Тыныш режимді» қосып, «Үзіліс-таймерді» қолданыңыз.' : 'Включите тихие настройки и используйте «Пауза-таймер».'}</p>}
        {seek.length > 0 && <p>{lang === 'kk' ? 'Бала мынаны іздейді: ' : 'Ребёнок, похоже, ищет: '}<b>{list(seek)}</b>. {lang === 'kk' ? '«Ауыр жұмыс» және «Аң-жаттығу» карточкалары көмектеседі.' : 'Помогут карточки «Тяжёлая работа» и «Зверо-зарядка».'}</p>}
        {!avoid.length && !seek.length && <p>{lang === 'kk' ? 'Айқын ерекшеліктер байқалмады.' : 'Выраженных особенностей не видно.'}</p>}
        <p className="muted">{lang === 'kk' ? 'Қиындықтар айқын болса, эрготерапевтпен немесе дефектологпен кеңесіңіз.' : 'Если трудности выраженные, обсудите их с эрготерапевтом или дефектологом.'}</p>
        <button className="btn primary" onClick={() => onDone({ correct: 1, total: 1 })}>{t(lang, 'done')}</button>
      </div>
    );
  }
  const scale: L10n[] = [
    { ru: 'Никогда', kk: 'Ешқашан' },
    { ru: 'Иногда', kk: 'Кейде' },
    { ru: 'Часто', kk: 'Жиі' },
  ];
  return (
    <div className="engine">
      <Dots total={qs.length} done={qi} />
      <p className="question">{qs[qi].q[lang]}</p>
      <div className="pick-row">
        {scale.map((s, k) => (
          <button key={k} className="chip big" onClick={() => { setAnswers([...answers, k]); setQi(qi + 1); }}>{s[lang]}</button>
        ))}
      </div>
    </div>
  );
}
