import { useState, type ReactNode } from 'react';
import { DIR_NAMES, levelName, t, tp, type UIKey } from '../i18n';
import { startLevel } from '../program';
import { useStore } from '../store';
import { Icon } from '../ui/Icon';
import { DirTile, Segmented } from '../ui/kit';
import { DIRS, type AgeGroup, type ChildProfile, type Dir, type Lang, type Settings } from '../types';
import { downloadReminder } from './reminder';

type Draft = Omit<ChildProfile, 'id' | 'levels' | 'log' | 'createdAt'>;

function Q({ title, why, children }: { title: string; why?: string; children: ReactNode }) {
  return (
    <div className="q">
      <p className="q-title">{title}</p>
      {why && <p className="q-why"><Icon name="info" size={16} />{why}</p>}
      {children}
    </div>
  );
}

function Choice({ sel, onClick, children, sub }: { sel: boolean; onClick: () => void; children: ReactNode; sub?: string }) {
  return (
    <button className={`choice ${sel ? 'sel' : ''}`} aria-pressed={sel} onClick={onClick}>
      <span>{children}{sub && <small>{sub}</small>}</span>
      <span className="tick"><Icon name="check" size={14} /></span>
    </button>
  );
}

function Single<T extends string>({ value, options, onChange, grid }: { value: T; options: [T, ReactNode, string?][]; onChange: (v: T) => void; grid?: boolean }) {
  return (
    <div className={`choices ${grid ? 'grid2' : ''}`} role="radiogroup">
      {options.map(([v, label, sub]) => <Choice key={v} sel={value === v} sub={sub} onClick={() => onChange(v)}>{label}</Choice>)}
    </div>
  );
}

const toggle = <T,>(arr: T[], x: T) => (arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x]);

/**
 * Анкета ребёнка: 3 смысловых блока (+ режим при первом запуске) и итог «что мы настроили».
 * С `initial` работает как редактирование анкеты из профиля.
 */
export function Onboarding({ onFinish, onCancel, isFirst, initial }: { onFinish: (startNow: boolean) => void; onCancel?: () => void; isFirst: boolean; initial?: ChildProfile }) {
  const { lang, addChild, updateChild, state, setSettings } = useStore();
  const tt = (k: UIKey) => t(lang, k);
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(() => initial
    ? { name: initial.name, ageGroup: initial.ageGroup, childLang: initial.childLang, focus: initial.focus, speech: initial.speech, sensitive: initial.sensitive, attention: initial.attention, interest: initial.interest }
    : { name: '', ageGroup: '3-5', childLang: lang, focus: [], speech: 'words', sensitive: [], attention: 'mid', interest: 'animals' });
  const [limit, setLimit] = useState<Settings['sessionLimitMin']>(state.settings.sessionLimitMin);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  const blocks: { kicker: UIKey; title: UIKey; body: ReactNode }[] = [
    {
      kicker: 'obBlock1', title: 'obBlock1Title',
      body: (
        <>
          <Q title={tt('obName')} why={`${tt('obNameHint')} (${tt('optional')})`}>
            <input className="input" value={d.name} maxLength={30} onChange={(e) => set({ name: e.target.value })} placeholder={tt('namePh')} autoComplete="off" />
          </Q>
          <Q title={tt('obAge')} why={tt('whyAge')}>
            <Single<AgeGroup> value={d.ageGroup} onChange={(v) => set({ ageGroup: v })} options={[
              ['3-5', tt('age35')], ['6-8', tt('age68')], ['9-12', <>{tt('age912')} <span className="badge sun">{tt('betaBadge')}</span></>],
            ]} />
            {d.ageGroup === '9-12' && <p className="note"><Icon name="info" size={18} />{tt('age912Note')}</p>}
          </Q>
          <Q title={tt('obChildLang')} why={tt('whyLang')}>
            <Segmented<Lang> value={d.childLang} onChange={(v) => set({ childLang: v })} options={[['kk', 'Қазақша'], ['ru', 'Русский']]} />
          </Q>
        </>
      ),
    },
    {
      kicker: 'obBlock2', title: 'obBlock2Title',
      body: (
        <>
          <Q title={tt('obFocus')} why={tt('whyFocus')}>
            <div className="choices">
              {DIRS.filter((x) => x !== 'PR').map((dir: Dir) => (
                <Choice key={dir} sel={d.focus.includes(dir)} onClick={() => set({ focus: toggle(d.focus, dir) })}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}><DirTile dir={dir} size={36} />{DIR_NAMES[dir][lang]}</span>
                </Choice>
              ))}
            </div>
          </Q>
          <Q title={tt('obSpeech')} why={tt('whySpeech')}>
            <Single value={d.speech} onChange={(v) => set({ speech: v })} grid options={[
              ['none', tt('speechNone')], ['words', tt('speechWords')], ['phrases', tt('speechPhrases')], ['fluent', tt('speechFluent')],
            ]} />
          </Q>
        </>
      ),
    },
    {
      kicker: 'obBlock3', title: 'obBlock3Title',
      body: (
        <>
          <Q title={tt('obSensitive')} why={tt('whySens')}>
            <div className="choices">
              {(['sound', 'light', 'touch'] as const).map((s) => (
                <Choice key={s} sel={d.sensitive.includes(s)} onClick={() => set({ sensitive: toggle(d.sensitive, s) })}>
                  {tt(s === 'sound' ? 'sensSound' : s === 'light' ? 'sensLight' : 'sensTouch')}
                </Choice>
              ))}
              <Choice sel={d.sensitive.length === 0} onClick={() => set({ sensitive: [] })}>{tt('sensNone')}</Choice>
            </div>
          </Q>
          <Q title={tt('obAttention')} why={tt('whyAtt')}>
            <Single value={d.attention} onChange={(v) => set({ attention: v })} options={[
              ['short', tt('attShort')], ['mid', tt('attMid')], ['long', tt('attLong')],
            ]} />
          </Q>
          <Q title={tt('obInterest')} why={tt('whyInt')}>
            <Single value={d.interest} onChange={(v) => set({ interest: v })} grid options={[
              ['animals', `🐾 ${tt('intAnimals')}`], ['transport', `🚗 ${tt('intTransport')}`], ['space', `🚀 ${tt('intSpace')}`], ['food', `🍎 ${tt('intFood')}`], ['other', `✨ ${tt('intOther')}`],
            ]} />
          </Q>
        </>
      ),
    },
  ];
  if (isFirst)
    blocks.push({
      kicker: 'obBlock4', title: 'obBlock4Title',
      body: (
        <>
          <Q title={tt('sessionLimit')} why={tt('limitHint')}>
            <Segmented value={limit} onChange={setLimit} options={([10, 15, 20] as const).map((m) => [m, `${m} ${tt('minutes')}`])} />
          </Q>
          <Q title={tt('obReminder')} why={tt('obReminderHint')}>
            <div className="row" style={{ justifyContent: 'flex-start', marginTop: 0 }}>
              <input className="input time" type="time" value={state.settings.reminderTime} onChange={(e) => setSettings({ reminderTime: e.target.value })} />
              <button className="btn quiet" onClick={() => downloadReminder(lang, state.settings.reminderTime)}><Icon name="calendar" size={20} />{tt('addToCalendar')}</button>
            </div>
          </Q>
        </>
      ),
    });

  const applied = (): Partial<Settings> => {
    const p: Partial<Settings> = {};
    if (d.sensitive.includes('sound')) p.sound = false;
    if (d.sensitive.includes('light')) p.reduceMotion = true;
    if (isFirst) p.sessionLimitMin = limit;
    else if (d.attention === 'short') p.sessionLimitMin = 10;
    return p;
  };

  const save = (startNow: boolean) => {
    setSettings(applied());
    if (initial) updateChild(initial.id, d);
    else addChild(d);
    onFinish(startNow);
  };

  const goNext = () => {
    if (initial && step === blocks.length - 1) return save(false);
    // короткое внимание → предлагаем короткое занятие ещё до блока «Режим»
    if (step === 2 && isFirst && d.attention === 'short') setLimit(10);
    setStep(step + 1);
    window.scrollTo(0, 0);
  };

  // итог: показываем, что именно мы настроили и почему
  if (step >= blocks.length) {
    const p = applied();
    const lim = p.sessionLimitMin ?? state.settings.sessionLimitMin;
    const items: [string, string][] = [
      ['today', tt('sumDaily')],
      ['target', d.focus.length ? `${tt('sumFocus')} ${d.focus.map((x) => DIR_NAMES[x][lang].toLowerCase()).join(', ')}` : tt('sumFocusAll')],
      ['progress', tp(lang, 'sumLevel', { lvl: levelName(lang, startLevel(d)) })],
      ['clock', tp(lang, 'sumLimit', { n: lim })],
    ];
    if (p.sound === false) items.push(['sound', tt('sumQuiet')]);
    if (p.reduceMotion) items.push(['motion', tt('sumMotion')]);
    return (
      <main className="screen ob">
        <div className="ob-top"><div className="ob-steps">{blocks.map((_, k) => <i key={k} className="on" />)}</div></div>
        <p className="ob-kicker">{tt('obReady')}</p>
        <h1>{d.name.trim() ? tp(lang, 'planForName', { name: d.name.trim() }) : tt('obPlanTitle')}</h1>
        <p className="muted">{tt('sumChangeLater')}</p>
        <div className="group summary">
          {items.map(([ic, text]) => (
            <div className="row-item" key={text}><span className="row-ic"><Icon name={ic} size={20} /></span><span className="row-main">{text}</span></div>
          ))}
        </div>
        <p className="note sun"><Icon name="heart" size={18} />{tt('obPlanText')}</p>
        <div className="ob-foot" style={{ flexDirection: 'column' }}>
          <button className="btn primary big" onClick={() => save(true)}><Icon name="play" size={20} />{tt('startFirst')}</button>
          <button className="btn ghost" onClick={() => save(false)}>{tt('laterHome')}</button>
        </div>
      </main>
    );
  }
  const b = blocks[step];
  const last = step === blocks.length - 1;
  return (
    <main className="screen ob">
      <div className="ob-top">
        {(step > 0 || onCancel) && (
          <button className="icon-back" aria-label={tt('back')} onClick={() => (step > 0 ? setStep(step - 1) : onCancel?.())}><Icon name="back" /></button>
        )}
        <div className="ob-steps">{blocks.map((_, k) => <i key={k} className={k <= step ? 'on' : ''} />)}</div>
      </div>
      <p className="ob-kicker">{tt(b.kicker)}</p>
      <h1>{initial && step === 0 ? tt('editTitle') : tt(b.title)}</h1>
      {b.body}
      <div className="ob-foot">
        <button className="btn primary big" onClick={goNext}>{last && initial ? tt('save') : tt('next')}</button>
      </div>
    </main>
  );
}
