import { useMemo, useRef, useState } from 'react';
import { chime } from '../feedback';
import type { EngineProps, L10n } from '../types';
import { Dots, Pic, Prompt, keyOf, shuffle, useWiggle, type Visual } from './common';

/* ───────────── G01 Сортировка ───────────── */

export interface SortPhase {
  prompt: L10n;
  bins: { key: string; v: Visual }[];
  items: { v: Visual; bin: string }[];
}
export interface SortConfig {
  phases: SortPhase[];
}

export function Sort({ config, lang, onDone }: EngineProps<SortConfig>) {
  const queue = useMemo(
    () => config.phases.flatMap((p, pi) => shuffle(p.items).map((it) => ({ ...it, pi }))),
    [config],
  );
  const [i, setI] = useState(0);
  const errors = useRef(0);
  const [wig, wiggle] = useWiggle();
  const cur = queue[i];
  const phase = config.phases[cur.pi];

  const choose = (bin: string) => {
    if (bin !== cur.bin) {
      errors.current++;
      wiggle(bin);
      chime('soft');
      return;
    }
    chime();
    if (i + 1 >= queue.length) onDone({ correct: Math.max(0, queue.length - errors.current), total: queue.length });
    else setI(i + 1);
  };

  return (
    <div className="engine">
      <Prompt text={phase.prompt[lang]} lang={lang} />
      <Dots total={queue.length} done={i} />
      <div className="sort-item" key={i}><Pic v={cur.v} px={110} /></div>
      <div className="bins">
        {phase.bins.map((b) => (
          <button key={b.key} className={`bin ${wig === b.key ? 'wiggle' : ''}`} onClick={() => choose(b.key)}>
            <Pic v={b.v} px={64} lang={lang} showLabel />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────────── G03 Сопоставление / G11 Слушай и выбери ───────────── */

export interface MatchRound {
  prompt: L10n;
  /** Что показать над вариантами (например, предмет для поиска тени). */
  show?: Visual;
  options: Visual[];
  /** Индекс правильного варианта в options. */
  answer: number;
}
export interface MatchConfig {
  rounds: MatchRound[];
  /** Подписи под вариантами. */
  labels?: boolean;
}

export function Match({ config, lang, onDone }: EngineProps<MatchConfig>) {
  const rounds = useMemo(
    () => config.rounds.map((r) => {
      const order = shuffle(r.options.map((_, k) => k));
      return { ...r, order };
    }),
    [config],
  );
  const [i, setI] = useState(0);
  const errors = useRef(0);
  const [wig, wiggle] = useWiggle();
  const r = rounds[i];

  const choose = (k: number) => {
    if (k !== r.answer) {
      errors.current++;
      wiggle(String(k));
      chime('soft');
      return;
    }
    chime();
    if (i + 1 >= rounds.length) onDone({ correct: Math.max(0, rounds.length - errors.current), total: rounds.length });
    else setI(i + 1);
  };

  return (
    <div className="engine">
      <Prompt text={r.prompt[lang]} lang={lang} />
      <Dots total={rounds.length} done={i} />
      {r.show && <div className="show" key={`s${i}`}><Pic v={r.show} px={120} /></div>}
      <div className={`options n${r.options.length}`} key={i}>
        {r.order.map((k) => (
          <button key={k} className={`option ${wig === String(k) ? 'wiggle' : ''}`} onClick={() => choose(k)}>
            <Pic v={r.options[k]} px={r.options.length > 4 ? 64 : 84} lang={lang} showLabel={config.labels} />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────────── G04 Последовательность ───────────── */

export interface SeqConfig {
  prompt: L10n;
  /** Шаги в правильном порядке. */
  steps: Visual[];
  labels?: boolean;
}

export function Sequence({ config, lang, onDone }: EngineProps<SeqConfig>) {
  const pool = useMemo(() => {
    let s = shuffle(config.steps.map((_, k) => k));
    if (s.every((v, k) => v === k) && s.length > 1) s = [...s.slice(1), s[0]];
    return s;
  }, [config]);
  const [placed, setPlaced] = useState<number[]>([]);
  const errors = useRef(0);
  const [wig, wiggle] = useWiggle();

  const pick = (k: number) => {
    if (k !== placed.length) {
      errors.current++;
      wiggle(String(k));
      chime('soft');
      return;
    }
    chime();
    const next = [...placed, k];
    setPlaced(next);
    if (next.length === config.steps.length) {
      const n = config.steps.length;
      setTimeout(() => onDone({ correct: Math.max(0, n - errors.current), total: n }), 700);
    }
  };

  return (
    <div className="engine">
      <Prompt text={config.prompt[lang]} lang={lang} />
      <div className="slots">
        {config.steps.map((s, k) => (
          <div key={k} className={`slot ${placed.length > k ? 'filled' : ''}`}>
            <span className="slot-n">{k + 1}</span>
            {placed.length > k && <Pic v={s} px={60} lang={lang} showLabel={config.labels} />}
          </div>
        ))}
      </div>
      <div className="options">
        {pool.filter((k) => !placed.includes(k)).map((k) => (
          <button key={k} className={`option ${wig === String(k) ? 'wiggle' : ''}`} onClick={() => pick(k)}>
            <Pic v={config.steps[k]} px={70} lang={lang} showLabel={config.labels} />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────────── G05 Визуальный поиск ───────────── */

export interface FindRound {
  prompt: L10n;
  target?: Visual;
  grid: Visual[];
  /** Если не задано — ответы = все клетки, совпадающие с target. */
  answers?: number[];
}
export interface FindConfig {
  rounds: FindRound[];
}

export function Find({ config, lang, onDone }: EngineProps<FindConfig>) {
  const rounds = useMemo(
    () => config.rounds.map((r) => {
      const order = shuffle(r.grid.map((_, k) => k));
      const ans = r.answers ?? r.grid.map((g, k) => (r.target && keyOf(g) === keyOf(r.target) ? k : -1)).filter((k) => k >= 0);
      return { ...r, order, ans };
    }),
    [config],
  );
  const [i, setI] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const errors = useRef(0);
  const total = useRef(0);
  const [wig, wiggle] = useWiggle();
  const r = rounds[i];

  const tap = (k: number) => {
    if (found.includes(k)) return;
    if (!r.ans.includes(k)) {
      errors.current++;
      wiggle(String(k));
      chime('soft');
      return;
    }
    chime();
    const f = [...found, k];
    if (f.length < r.ans.length) return setFound(f);
    total.current += r.ans.length;
    if (i + 1 >= rounds.length) {
      onDone({ correct: Math.max(0, total.current - errors.current), total: total.current });
    } else {
      setFound([]);
      setI(i + 1);
    }
  };

  return (
    <div className="engine">
      <Prompt text={r.prompt[lang]} lang={lang} />
      <Dots total={rounds.length} done={i} />
      {r.target && <div className="show"><Pic v={r.target} px={90} /></div>}
      <div className={`grid g${Math.min(r.grid.length, 9)}`} key={i}>
        {r.order.map((k) => (
          <button key={k} className={`cell ${found.includes(k) ? 'found' : ''} ${wig === String(k) ? 'wiggle' : ''}`} onClick={() => tap(k)}>
            <Pic v={r.grid[k]} px={r.grid.length > 6 ? 56 : 72} />
          </button>
        ))}
      </div>
    </div>
  );
}
