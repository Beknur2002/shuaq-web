import type { ReactNode } from 'react';
import type { Dir } from '../types';
import { Icon } from './Icon';

/** У каждого направления своя иконка и свой тихий цвет (цвет не единственный носитель смысла: есть иконка и подпись). */
export const DIR_STYLE: Record<Dir, { icon: string; bg: string; fg: string }> = {
  SR: { icon: 'bubble', bg: '#DCEAF0', fg: '#3B6A82' },
  AT: { icon: 'target', bg: '#F8E5CF', fg: '#9A5F27' },
  SP: { icon: 'speech', bg: '#E0EDDC', fg: '#3D7550' },
  EM: { icon: 'smile', bg: '#F4E0DE', fg: '#9C524B' },
  CG: { icon: 'puzzle', bg: '#E7E3F2', fg: '#5B518D' },
  MT: { icon: 'hand', bg: '#F1E9D2', fg: '#7C6529' },
  DL: { icon: 'home', bg: '#D9ECE7', fg: '#2D7064' },
  PR: { icon: 'book', bg: '#E3E7EB', fg: '#475766' },
};

export function DirTile({ dir, size = 44 }: { dir: Dir; size?: number }) {
  const s = DIR_STYLE[dir];
  return (
    <span className="dir-tile" style={{ background: s.bg, color: s.fg, width: size, height: size }}>
      <Icon name={s.icon} size={Math.round(size * 0.52)} />
    </span>
  );
}

/** Знак Shuaq: солнце встаёт над горизонтом («шуақ» — тёплый солнечный свет). */
export function Mark({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="mark">
      <circle cx="32" cy="32" r="32" fill="#F2B33D" />
      <path d="M14 40a18 18 0 0 1 36 0Z" fill="#FBFCF8" />
      <g stroke="#FBFCF8" strokeWidth="3.2" strokeLinecap="round">
        <path d="M32 11v5M17.5 17l3.4 3.4M46.5 17l-3.4 3.4M9.5 30h4.5M50 30h4.5" />
        <path d="M11 46h42" />
      </g>
    </svg>
  );
}

export function Toggle({ checked, onChange, label, icon, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; icon?: string; hint?: string }) {
  return (
    <button className="row-item" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
      {icon && <span className="row-ic"><Icon name={icon} size={20} /></span>}
      <span className="row-main">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </span>
      <span className={`switch ${checked ? 'on' : ''}`} aria-hidden><i /></span>
    </button>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: [T, ReactNode][]; onChange: (v: T) => void; label?: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={String(v)} role="radio" aria-checked={value === v} className={value === v ? 'sel' : ''} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export function Section({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="section">
      {(title || action) && (
        <div className="section-head">
          {title && <h2>{title}</h2>}
          {action}
        </div>
      )}
      <div className="group">{children}</div>
    </section>
  );
}

export function TopBar({ onBack, backLabel, title }: { onBack: () => void; backLabel: string; title?: string }) {
  return (
    <header className="topbar">
      <button className="icon-back" onClick={onBack} aria-label={backLabel}><Icon name="back" /></button>
      {title && <span className="topbar-title">{title}</span>}
    </header>
  );
}
