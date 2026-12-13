import { useState, type ReactNode } from 'react';
import { DIR_ICONS, DIR_NAMES, t, type UIKey } from '../i18n';
import { useStore } from '../store';
import { DIRS, type AgeGroup, type ChildProfile, type Dir, type Lang } from '../types';
import { downloadReminder } from './reminder';

type Draft = Omit<ChildProfile, 'id' | 'levels' | 'log' | 'createdAt'>;

function Choice<T extends string>({ value, options, onChange }: { value: T; options: [T, ReactNode][]; onChange: (v: T) => void }) {
  return (
    <div className="choices">
      {options.map(([v, label]) => (
        <button key={v} className={`choice ${value === v ? 'sel' : ''}`} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  );
}

export function Onboarding({ onFinish, isFirst }: { onFinish: (startNow: boolean) => void; isFirst: boolean }) {
  const { lang, addChild, state, setSettings } = useStore();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>({
    name: '',
    ageGroup: '3-5',
    childLang: lang,
    focus: [],
    speech: 'words',
    sensitive: [],
    attention: 'mid',
    interest: 'animals',
  });
  const set = (p: Partial<Draft>) => setD({ ...d, ...p });
  const tt = (k: UIKey) => t(lang, k);

  const steps: { title: string; hint?: string; body: ReactNode }[] = [
    {
      title: tt('obName'),
      hint: `${tt('obNameHint')} (${tt('optional')})`,
      body: <input className="input" value={d.name} maxLength={30} onChange={(e) => set({ name: e.target.value })} autoFocus />,
    },
    {
      title: tt('obAge'),
      hint: tt('obAgeHint'),
      body: (
        <>
          <Choice<AgeGroup> value={d.ageGroup} onChange={(v) => set({ ageGroup: v })} options={[
            ['3-5', tt('age35')],
            ['6-8', tt('age68')],
            ['9-12', <>{tt('age912')} <span className="badge">{tt('betaBadge')}</span></>],
          ]} />
          {d.ageGroup === '9-12' && <p className="note">{tt('age912Note')}</p>}
        </>
      ),
    },
    {
      title: tt('obChildLang'),
      body: <Choice<Lang> value={d.childLang} onChange={(v) => set({ childLang: v })} options={[['kk', 'Қазақша'], ['ru', 'Русский']]} />,
    },
    {
      title: tt('obFocus'),
      hint: tt('obFocusHint'),
      body: (
        <div className="choices">
          {DIRS.filter((x) => x !== 'PR').map((dir: Dir) => (
            <button key={dir} className={`choice ${d.focus.includes(dir) ? 'sel' : ''}`}
              onClick={() => set({ focus: d.focus.includes(dir) ? d.focus.filter((x) => x !== dir) : [...d.focus, dir] })}>
              {DIR_ICONS[dir]} {DIR_NAMES[dir][lang]}
            </button>
          ))}
        </div>
      ),
    },
    {
      title: tt('obSpeech'),
      body: <Choice value={d.speech} onChange={(v) => set({ speech: v })} options={[
        ['none', tt('speechNone')], ['words', tt('speechWords')], ['phrases', tt('speechPhrases')], ['fluent', tt('speechFluent')],
      ]} />,
    },
    {
      title: tt('obSensitive'),
      body: (
        <div className="choices">
          {(['sound', 'light', 'touch'] as const).map((s) => (
            <button key={s} className={`choice ${d.sensitive.includes(s) ? 'sel' : ''}`}
              onClick={() => set({ sensitive: d.sensitive.includes(s) ? d.sensitive.filter((x) => x !== s) : [...d.sensitive, s] })}>
              {tt(s === 'sound' ? 'sensSound' : s === 'light' ? 'sensLight' : 'sensTouch')}
            </button>
          ))}
          <button className={`choice ${d.sensitive.length === 0 ? 'sel' : ''}`} onClick={() => set({ sensitive: [] })}>{tt('sensNone')}</button>
        </div>
      ),
    },
    {
      title: tt('obAttention'),
      body: <Choice value={d.attention} onChange={(v) => set({ attention: v })} options={[
        ['short', tt('attShort')], ['mid', tt('attMid')], ['long', tt('attLong')],
      ]} />,
    },
    {
      title: tt('obInterest'),
      body: <Choice value={d.interest} onChange={(v) => set({ interest: v })} options={[
        ['animals', `🐾 ${tt('intAnimals')}`], ['transport', `🚗 ${tt('intTransport')}`], ['space', `🚀 ${tt('intSpace')}`], ['food', `🍎 ${tt('intFood')}`], ['other', tt('intOther')],
      ]} />,
    },
  ];
  if (isFirst)
    steps.push({
      title: tt('obReminder'),
      hint: tt('obReminderHint'),
      body: (
        <div className="row wrap">
          <input className="input time" type="time" value={state.settings.reminderTime} onChange={(e) => setSettings({ reminderTime: e.target.value })} />
          <button className="btn" onClick={() => downloadReminder(lang, state.settings.reminderTime)}>📅 {tt('addToCalendar')}</button>
        </div>
      ),
    });

  const finish = (startNow: boolean) => {
    // Чувствительность к звукам → тихий режим по умолчанию; к свету/движению → меньше анимации.
    if (d.sensitive.includes('sound')) setSettings({ sound: false });
    if (d.sensitive.includes('light')) setSettings({ reduceMotion: true });
    if (d.attention === 'short') setSettings({ sessionLimitMin: 10 });
    addChild(d);
    onFinish(startNow);
  };

  if (step >= steps.length)
    return (
      <main className="screen center">
        <div className="logo" aria-hidden>🌱</div>
        <h1>{tt('obPlanTitle')}</h1>
        <p>{tt('obPlanText')}</p>
        <button className="btn primary big" onClick={() => finish(true)}>{tt('startFirst')}</button>
        <button className="btn ghost" onClick={() => finish(false)}>{tt('today')}</button>
      </main>
    );

  const s = steps[step];
  return (
    <main className="screen onboarding">
      <div className="progressbar"><span style={{ width: `${((step + 1) / (steps.length + 1)) * 100}%` }} /></div>
      <h1>{s.title}</h1>
      {s.hint && <p className="muted">{s.hint}</p>}
      <div className="ob-body">{s.body}</div>
      <div className="row bottom">
        {step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}>{tt('back')}</button>}
        <button className="btn primary" onClick={() => setStep(step + 1)}>{tt('next')}</button>
      </div>
    </main>
  );
}
