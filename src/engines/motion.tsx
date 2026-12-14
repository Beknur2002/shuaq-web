import { useEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react';
import { chime } from '../feedback';
import { LEX, type WordKey } from '../lexicon';
import type { EngineProps, L10n } from '../types';
import { Emoji, emojiSrc } from '../ui/Emoji';

/** Эмодзи-картинка внутри SVG (по центру точки). */
function SvgEmoji({ e, x, y, size, opacity = 1 }: { e: string; x: number; y: number; size: number; opacity?: number }) {
  const src = emojiSrc(e);
  return src
    ? <image href={src} x={x - size / 2} y={y - size / 2} width={size} height={size} opacity={opacity} />
    : <text x={x} y={y + size * 0.35} fontSize={size * 0.85} textAnchor="middle" opacity={opacity}>{e}</text>;
}
import { Dots, Prompt } from './common';

/* ───────────── G06 Стоп — Иди ───────────── */

export interface StopGoConfig {
  prompt: L10n;
  rounds: number;
  /** Сколько миллисекунд сигнал виден. */
  showMs: number;
  /** Доля красных сигналов, 0..1. */
  red: number;
}

export function StopGo({ config, lang, onDone }: EngineProps<StopGoConfig>) {
  const seq = useMemo(() => {
    const n = config.rounds;
    const reds = Math.round(n * config.red);
    const arr = Array.from({ length: n }, (_, k) => k < reds);
    for (let k = arr.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [arr[k], arr[j]] = [arr[j], arr[k]];
    }
    if (arr[0]) [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
    return arr;
  }, [config]);
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [visible, setVisible] = useState(false);
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const correct = useRef(0);
  const tapped = useRef(false);

  useEffect(() => {
    if (!started) return;
    if (i >= seq.length) {
      onDone({ correct: correct.current, total: seq.length });
      return;
    }
    tapped.current = false;
    const show = setTimeout(() => setVisible(true), 700);
    const hide = setTimeout(() => {
      setVisible(false);
      if (!tapped.current && seq[i]) correct.current++; // удержался на красном
      setI((x) => x + 1);
    }, 700 + config.showMs);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [started, i]); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = () => {
    if (!visible || tapped.current) return;
    tapped.current = true;
    const isRed = seq[i];
    if (!isRed) {
      correct.current++;
      chime();
      setFlash('ok');
    } else {
      chime('soft');
      setFlash('no');
    }
    setTimeout(() => setFlash(null), 300);
  };

  if (!started)
    return (
      <div className="engine">
        <Prompt text={config.prompt[lang]} lang={lang} />
        <div className="stopgo-legend"><span className="sg green" /> 👆 &nbsp;&nbsp; <span className="sg red" /> ✋</div>
        <button className="btn primary big" onClick={() => setStarted(true)}>▶</button>
      </div>
    );

  return (
    <div className="engine">
      <Dots total={seq.length} done={i} />
      <button className={`stopgo-pad ${flash ?? ''}`} onPointerDown={tap} aria-label="tap">
        {visible && <span className={`sg big ${seq[i] ? 'red' : 'green'}`} />}
      </button>
    </div>
  );
}

/* ───────────── G08 Дорожка ───────────── */

export interface PathConfig {
  prompt: L10n;
  shape: 'line' | 'wave' | 'zigzag' | 'loop' | 'dots';
  /** Допуск в единицах viewBox (300×200). Чем меньше, тем сложнее. */
  tolerance: number;
  reps: number;
  /** Кто едет по дорожке. */
  rider?: WordKey;
}

function pathPoints(shape: PathConfig['shape']): [number, number][] {
  const pts: [number, number][] = [];
  for (let k = 0; k <= 100; k++) {
    const t = k / 100;
    const x = 30 + t * 240;
    let y = 100;
    if (shape === 'wave') y = 100 + Math.sin(t * Math.PI * 2) * 50;
    if (shape === 'zigzag') y = 100 + ((Math.abs(((t * 4) % 2) - 1) * 2 - 1) * 55);
    if (shape === 'loop') {
      const a = t * Math.PI * 2;
      pts.push([150 + Math.cos(a - Math.PI) * 110, 100 + Math.sin(a - Math.PI) * 70]);
      continue;
    }
    if (shape === 'dots') y = 100 + Math.sin(t * Math.PI * 3) * 40;
    pts.push([x, y]);
  }
  return pts;
}

export function PathTrace({ config, lang, onDone }: EngineProps<PathConfig>) {
  const pts = useMemo(() => pathPoints(config.shape), [config.shape]);
  const [rep, setRep] = useState(0);
  const [prog, setProg] = useState(0);
  const [off, setOff] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const strays = useRef(0);
  const active = useRef(false);
  const d = pts.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');

  const toLocal = (e: RPE) => {
    const r = svg.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 300, ((e.clientY - r.top) / r.height) * 200] as const;
  };

  const move = (e: RPE) => {
    if (!active.current) return;
    const [x, y] = toLocal(e);
    let best = -1;
    for (let k = prog; k < Math.min(pts.length, prog + 8); k++) {
      const dist = Math.hypot(pts[k][0] - x, pts[k][1] - y);
      if (dist <= config.tolerance) best = k;
    }
    if (best >= 0) {
      setOff(false);
      if (best > prog) setProg(best);
      if (best >= pts.length - 1) {
        chime();
        active.current = false;
        if (rep + 1 >= config.reps) setTimeout(() => onDone({ correct: config.reps, total: config.reps + Math.min(strays.current, config.reps) }), 500);
        else setTimeout(() => { setRep(rep + 1); setProg(0); }, 600);
      }
    } else {
      const near = Math.hypot(pts[prog][0] - x, pts[prog][1] - y);
      if (near > config.tolerance * 1.6 && !off) {
        setOff(true);
        strays.current++;
      }
    }
  };

  const rider = LEX[config.rider ?? 'car'].e;
  const [rx, ry] = pts[prog];
  const isDots = config.shape === 'dots';

  return (
    <div className="engine">
      <Prompt text={config.prompt[lang]} lang={lang} />
      <Dots total={config.reps} done={rep} />
      <svg
        ref={svg}
        className="trace"
        viewBox="0 0 300 200"
        onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); active.current = true; move(e); }}
        onPointerMove={move}
        onPointerUp={() => { active.current = false; }}
      >
        <path d={d} fill="none" stroke="var(--track)" strokeWidth={config.tolerance * 1.6} strokeLinecap="round" strokeLinejoin="round" />
        {isDots
          ? pts.filter((_, k) => k % 8 === 0).map((p, k) => <circle key={k} cx={p[0]} cy={p[1]} r="3" fill="var(--ink-soft)" />)
          : <path d={d} fill="none" stroke="var(--ink-soft)" strokeWidth="2" strokeDasharray="5 6" />}
        <path d={pts.slice(0, prog + 1).map((p, k) => `${k ? 'L' : 'M'}${p[0]} ${p[1]}`).join('')} fill="none" stroke="var(--accent)" strokeWidth="6" strokeLinecap="round" />
        <SvgEmoji e="🏁" x={pts[pts.length - 1][0]} y={pts[pts.length - 1][1]} size={24} />
        <SvgEmoji e={rider} x={rx} y={ry} size={30} opacity={off ? 0.5 : 1} />
      </svg>
    </div>
  );
}

/* ───────────── G10 Ритм-дыхание ───────────── */

export interface BreathConfig {
  mode: 'ball' | 'candle';
  cycles: number;
  inhale: number;
  exhale: number;
}

const BREATH_TXT = {
  in: { ru: 'Вдох…', kk: 'Тыныс ал…' },
  out: { ru: 'Выдох…', kk: 'Тыныс шығар…' },
  hold: { ru: 'Держи палец и дуй медленно', kk: 'Саусағыңды ұстап, баяу үрле' },
  ball: { ru: 'Дыши вместе с шариком', kk: 'Шармен бірге тыныс ал' },
};

export function Breath({ config, lang, onDone }: EngineProps<BreathConfig>) {
  const [cycle, setCycle] = useState(0);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  // шар стартует маленьким, чтобы первый вдох был виден
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 60);
    return () => clearTimeout(id);
  }, []);
  // свеча
  const [flame, setFlame] = useState(1);
  const holding = useRef(false);

  useEffect(() => {
    if (config.mode !== 'ball') return;
    if (cycle >= config.cycles) {
      onDone({ correct: config.cycles, total: config.cycles });
      return;
    }
    const ms = (phase === 'in' ? config.inhale : config.exhale) * 1000;
    const id = setTimeout(() => {
      if (phase === 'in') setPhase('out');
      else {
        setPhase('in');
        setCycle((c) => c + 1);
      }
    }, ms);
    return () => clearTimeout(id);
  }, [phase, cycle]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (config.mode !== 'candle') return;
    const step = 100 / (config.exhale * 1000);
    const id = setInterval(() => {
      setFlame((f) => {
        const nf = holding.current ? f - step : Math.min(1, f + step * 0.5);
        if (nf <= 0) {
          chime();
          holding.current = false;
          setCycle((c) => {
            const n = c + 1;
            if (n >= config.cycles) setTimeout(() => onDone({ correct: config.cycles, total: config.cycles }), 600);
            return n;
          });
          return 1;
        }
        return nf;
      });
    }, 100);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (config.mode === 'candle')
    return (
      <div className="engine">
        <Prompt text={BREATH_TXT.hold[lang]} lang={lang} />
        <Dots total={config.cycles} done={cycle} />
        <div className="candle">
          <span className="flame" style={{ transform: `scale(${0.25 + flame * 0.75})`, opacity: 0.3 + flame * 0.7 }}>🔥</span>
          <span className="candle-body">🕯️</span>
        </div>
        <button
          className="btn primary big hold"
          onPointerDown={() => { holding.current = true; }}
          onPointerUp={() => { holding.current = false; }}
          onPointerLeave={() => { holding.current = false; }}
        >
          💨
        </button>
      </div>
    );

  const dur = phase === 'in' ? config.inhale : config.exhale;
  return (
    <div className="engine">
      <Prompt text={BREATH_TXT.ball[lang]} lang={lang} />
      <Dots total={config.cycles} done={cycle} />
      <div className="breath-wrap">
        <div className="breath-ball" style={{ transform: `scale(${ready && phase === 'in' ? 1 : 0.45})`, transitionDuration: `${dur}s` }} />
      </div>
      <div className="breath-label">{BREATH_TXT[phase][lang]}</div>
    </div>
  );
}

/* ───────────── G12 Причина и следствие ───────────── */

export interface CauseConfig {
  prompt: L10n;
  mode: 'tap' | 'bubbles' | 'aquarium';
  /** Сколько нажатий/пузырей до завершения; для аквариума — секунды. */
  goal: number;
  items?: WordKey[];
  /** Скорость пузырей в секундах на подъём. */
  speed?: number;
}

export function CauseEffect({ config, lang, onDone }: EngineProps<CauseConfig>) {
  const [count, setCount] = useState(0);
  const [bounce, setBounce] = useState<number | null>(null);
  const [bubbles, setBubbles] = useState<{ id: number; x: number; born: number }[]>([]);
  const [fish, setFish] = useState({ x: 50, y: 50 });
  const target = useRef({ x: 50, y: 50 });
  const area = useRef<HTMLDivElement>(null);
  const finished = useRef(false);

  const finish = (c: number, total: number) => {
    if (finished.current) return;
    finished.current = true;
    onDone({ correct: c, total });
  };

  // пузыри
  useEffect(() => {
    if (config.mode !== 'bubbles') return;
    let id = 0;
    const speed = (config.speed ?? 6) * 1000;
    const spawn = setInterval(() => {
      const now = Date.now();
      setBubbles((b) => [...b.filter((x) => now - x.born < speed), { id: ++id, x: 10 + Math.random() * 80, born: now }].slice(-8));
    }, 1100);
    return () => clearInterval(spawn);
  }, [config.mode, config.speed]);

  // аквариум: рыбка медленно плывёт к пальцу
  useEffect(() => {
    if (config.mode !== 'aquarium') return;
    const tick = setInterval(() => {
      setFish((f) => ({ x: f.x + (target.current.x - f.x) * 0.04, y: f.y + (target.current.y - f.y) * 0.04 }));
    }, 50);
    const end = setInterval(() => setCount((c) => c + 1), 1000);
    return () => {
      clearInterval(tick);
      clearInterval(end);
    };
  }, [config.mode]);

  useEffect(() => {
    if (config.mode === 'aquarium' && count >= config.goal) finish(1, 1);
    if (config.mode !== 'aquarium' && count >= config.goal) setTimeout(() => finish(config.goal, config.goal), 500);
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps

  const items = config.items ?? ['cat', 'car', 'star'];

  if (config.mode === 'tap')
    return (
      <div className="engine">
        <Prompt text={config.prompt[lang]} lang={lang} />
        <Dots total={config.goal} done={count} />
        <div className="tap-row">
          {items.map((w, k) => (
            <button
              key={w}
              className={`tap-obj ${bounce === k ? 'bounce' : ''}`}
              onClick={() => {
                setBounce(k);
                chime();
                setTimeout(() => setBounce(null), 700);
                setCount((c) => c + 1);
              }}
            >
              <Emoji e={LEX[w].e} />
            </button>
          ))}
        </div>
      </div>
    );

  if (config.mode === 'bubbles')
    return (
      <div className="engine">
        <Prompt text={config.prompt[lang]} lang={lang} />
        <Dots total={config.goal} done={Math.min(count, config.goal)} />
        <div className="bubble-area">
          {bubbles.map((b) => (
            <button
              key={b.id}
              className="bubble"
              style={{ left: `${b.x}%`, animationDuration: `${config.speed ?? 6}s` }}
              onPointerDown={() => {
                chime();
                setBubbles((all) => all.filter((x) => x.id !== b.id));
                setCount((c) => c + 1);
              }}
              aria-label="bubble"
            />
          ))}
        </div>
      </div>
    );

  return (
    <div className="engine">
      <Prompt text={config.prompt[lang]} lang={lang} />
      <div
        ref={area}
        className="aquarium"
        onPointerMove={(e) => {
          const r = area.current!.getBoundingClientRect();
          target.current = { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
        }}
        onPointerDown={(e) => {
          const r = area.current!.getBoundingClientRect();
          target.current = { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
        }}
      >
        <span className="fish" style={{ left: `${fish.x}%`, top: `${fish.y}%`, transform: `translate(-50%,-50%) scaleX(${target.current.x < fish.x ? 1 : -1})` }}>🐠</span>
        <span className="weed" style={{ left: '12%' }}>🌿</span>
        <span className="weed" style={{ left: '78%' }}>🪸</span>
        <div className="aq-timer" style={{ width: `${Math.min(100, (count / config.goal) * 100)}%` }} />
      </div>
    </div>
  );
}
