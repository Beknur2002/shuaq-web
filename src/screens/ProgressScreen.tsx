import { useState } from 'react';
import { can, historyDays } from '../access';
import { CARDS } from '../content/cards';
import { programWeek, weekGoal } from '../goalProgram';
import { DIR_NAMES, levelName, plural, t, tp, type UIKey } from '../i18n';
import { isoDate, sessionsByDay } from '../program';
import { buildReport, periodStart, type CardStat } from '../report';
import { useStore } from '../store';
import { Icon } from '../ui/Icon';
import { DIR_STYLE, DirTile, Mark, Section, Segmented, TopBar } from '../ui/kit';
import { DIRS, type ChildProfile, type Lang } from '../types';

const ddmm = (iso: string) => iso.slice(5).split('-').reverse().join('.');
const dmy = (iso: string) => iso.split('-').reverse().join('.');
const pct = (r: number | null) => (r === null ? '—' : `${Math.round(r * 100)} %`);

type Period = 7 | 30 | 90;

function ChangeRow({ s, lang, kind }: { s: CardStat; lang: Lang; kind: 'up' | 'hard' }) {
  return (
    <div className="dir-prog">
      <DirTile dir={s.card.dir} size={36} />
      <span className="card-main">
        <strong>{s.card.title[lang]}</strong>
        <small>
          {kind === 'up'
            ? tp(lang, 'levelUp', { from: levelName(lang, s.levelFrom), to: levelName(lang, s.levelNow) })
            : s.earlyStops >= 2 ? tp(lang, 'hardStops', { n: s.earlyStops }) : t(lang, 'hardHint')}
        </small>
      </span>
      {kind === 'up' ? <span className="lvl">↑</span> : s.rate !== null && <span className="lvl soft">{pct(s.rate)}</span>}
    </div>
  );
}

export function Progress({ onToday, onPlus, onReport }: { onToday: () => void; onPlus: () => void; onReport: () => void }) {
  const { lang, child, access } = useStore();
  const plus = can('fullHistory', access);
  const [period, setPeriod] = useState<Period>(30);
  if (!child) return null;
  const today = isoDate(new Date());
  const win: number = historyDays(access) ?? period; // без Plus — всегда 7 дней
  const days = sessionsByDay(child.log, today, win);
  const r = buildReport(child, CARDS, periodStart(today, win), today);
  const best = r.byDir[0];

  if (child.log.length === 0)
    return (
      <main className="screen">
        <h1 style={{ paddingTop: 10 }}>{t(lang, 'progress')}</h1>
        <div className="story center" style={{ padding: '32px 20px' }}>
          <Mark size={64} />
          <h2 style={{ marginTop: 14 }}>{t(lang, 'progressEmptyTitle')}</h2>
          <p className="muted">{t(lang, 'noData')}</p>
          <button className="btn primary big" onClick={onToday}><Icon name="play" size={20} />{t(lang, 'todayPlan')}</button>
        </div>
      </main>
    );

  const doneCards = new Set(child.log.filter((s) => !s.stoppedEarly).map((s) => s.cardId));

  return (
    <main className="screen">
      <h1 style={{ paddingTop: 10 }}>{t(lang, 'progress')}</h1>
      {plus && (
        <Segmented<Period> value={period} onChange={setPeriod} label={t(lang, 'periodLabel')}
          options={[[7, tp(lang, 'periodDays', { n: 7 })], [30, tp(lang, 'periodDays', { n: 30 })], [90, t(lang, 'period90')]]} />
      )}

      <div className="story">
        <p>
          {tp(lang, 'storyLead', { n: win })} <b>{plural(lang, r.sessions, 'session')}</b>, <b>{plural(lang, r.days, 'day')}</b> {t(lang, 'storyDays')}.
          {best && <> {t(lang, 'storyBest')} <b>{DIR_NAMES[best.dir][lang].toLowerCase()}</b>.</>}
          {plus && r.improved.length > 0 && <> {tp(lang, 'storyImproved', { n: r.improved.length })}</>}
        </p>
      </div>

      <Section title={tp(lang, 'activityN', { n: win })}>
        <div className="suns" style={{ gridTemplateColumns: `repeat(${Math.min(10, win)}, 1fr)` }} role="img" aria-label={`${tp(lang, 'activityN', { n: win })}: ${r.sessions}`}>
          {days.map((d) => (
            <span key={d.date} title={`${ddmm(d.date)}: ${d.count}`} className={`${d.count ? `l${Math.min(3, d.count)}` : ''} ${d.date === today ? 'today' : ''}`} />
          ))}
        </div>
        <div className="suns-axis"><span>{ddmm(days[0].date)}</span><span>{t(lang, 'today')}</span></div>
      </Section>

      {plus ? (
        <Section title={t(lang, 'whatChanges')}>
          {r.improved.map((s) => <ChangeRow key={s.card.id} s={s} lang={lang} kind="up" />)}
          {r.struggling.map((s) => <ChangeRow key={s.card.id} s={s} lang={lang} kind="hard" />)}
          {r.improved.length + r.struggling.length === 0 && <p className="under" style={{ paddingTop: 14 }}>{t(lang, 'changesEmpty')}</p>}
        </Section>
      ) : (
        <button className="note sun plus-nudge" onClick={onPlus}>
          <Icon name="star" size={18} /><span>{t(lang, 'historyInPlus')}</span><Icon name="chevron" size={18} />
        </button>
      )}

      <Section>
        <button className="row-item" onClick={can('pdfReport', access) ? onReport : onPlus}>
          <span className="row-ic"><Icon name="book" size={20} /></span>
          <span className="row-main">{t(lang, 'reportTitle')}<small>{t(lang, 'reportHint')}</small></span>
          {can('pdfReport', access) ? <Icon name="chevron" size={20} /> : <span className="plus-tag locked"><Icon name="lock" size={13} />Plus</span>}
        </button>
      </Section>

      <Section title={t(lang, 'byDir')} action={<small className="muted">{doneCards.size}/{CARDS.length}</small>}>
        {DIRS.map((d) => {
          const all = CARDS.filter((c) => c.dir === d);
          const n = all.filter((c) => doneCards.has(c.id)).length;
          return (
            <div className="dir-prog" key={d}>
              <DirTile dir={d} size={40} />
              <span className="card-main">
                <strong>{DIR_NAMES[d][lang]}</strong>
                <span className="meter"><i style={{ width: `${(n / all.length) * 100}%`, background: DIR_STYLE[d].fg }} /></span>
              </span>
              <b className="muted">{n}/{all.length}</b>
            </div>
          );
        })}
      </Section>
      <p className="note"><Icon name="info" size={18} />{t(lang, 'levelHint')}</p>
    </main>
  );
}

const SPEECH: Record<ChildProfile['speech'], UIKey> = { none: 'speechNone', words: 'speechWords', phrases: 'speechPhrases', fluent: 'speechFluent' };
const ATT: Record<ChildProfile['attention'], UIKey> = { short: 'attShort', mid: 'attMid', long: 'attLong' };
const SENS: Record<'sound' | 'light' | 'touch', UIKey> = { sound: 'sensSound', light: 'sensLight', touch: 'sensTouch' };

/** Отчёт для специалиста: печать или «Сохранить как PDF» средствами браузера. Язык отчёта выбирается отдельно. */
export function Report({ onBack }: { onBack: () => void }) {
  const { lang, child } = useStore();
  const [period, setPeriod] = useState<30 | 90>(30);
  const [rl, setRl] = useState<Lang>(lang);
  if (!child) return null;
  const today = isoDate(new Date());
  const from = periodStart(today, period);
  const r = buildReport(child, CARDS, from, today);
  const p = child.program;
  const k = p ? programWeek(p, today) : 4;
  const tt = (key: UIKey) => t(rl, key);

  const facts: [string, string][] = [
    [tt('ageGroup'), child.ageGroup.replace('-', '–')],
    [tt('childLang'), child.childLang === 'kk' ? 'Қазақша' : 'Русский'],
    [tt('repFocus'), child.focus.length ? child.focus.map((d) => DIR_NAMES[d][rl]).join(', ') : '—'],
    [tt('obSpeech'), tt(SPEECH[child.speech])],
    [tt('obAttention'), tt(ATT[child.attention])],
    [tt('obSensitive'), child.sensitive.length ? child.sensitive.map((s) => tt(SENS[s])).join(', ') : tt('sensNone')],
  ];

  return (
    <main className="screen">
      <div className="no-print">
        <TopBar onBack={onBack} backLabel={t(lang, 'back')} title={t(lang, 'reportTitle')} />
        <p className="muted">{t(lang, 'reportIntro')}</p>
        <div className="rep-controls">
          <Segmented<30 | 90> value={period} onChange={setPeriod} label={t(lang, 'periodLabel')} options={[[30, tp(lang, 'periodDays', { n: 30 })], [90, t(lang, 'period90')]]} />
          <Segmented<Lang> value={rl} onChange={setRl} label={t(lang, 'reportLang')} options={[['ru', 'Рус'], ['kk', 'Қаз']]} />
        </div>
        <button className="btn primary big" onClick={() => window.print()}><Icon name="book" size={20} />{t(lang, 'reportPrint')}</button>
      </div>

      <article className="report" lang={rl}>
        <header className="rep-head">
          <Mark size={40} />
          <div>
            <h1>{tt('repTitle')}</h1>
            <p>{dmy(from)} – {dmy(today)}</p>
          </div>
        </header>

        <h2>{tt('repChild')}{child.name.trim() ? `: ${child.name.trim()}` : ''}</h2>
        <dl className="rep-facts">{facts.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>

        <h2>{tt('repSummary')}</h2>
        <div className="rep-nums">
          <div><b>{r.days}</b><span>{tt('repDays')}</span></div>
          <div><b>{r.sessions}</b><span>{tt('repSessions')}</span></div>
          <div><b>{r.earlyStops}</b><span>{tt('repStops')}</span></div>
        </div>
        {p && k < 4 && <p>{tp(rl, 'repProgram', { n: k + 1, goal: weekGoal(p, k).goal.title[rl] })}</p>}

        {r.byCard.length > 0 ? (
          <>
            <h2>{tt('repCards')}</h2>
            <table className="rep-table">
              <thead><tr><th>{tt('repCard')}</th><th>{tt('repSessionsShort')}</th><th>{tt('repRate')}</th><th>{tt('level')}</th><th>{tt('repStopsShort')}</th></tr></thead>
              <tbody>
                {r.byCard.map((s) => (
                  <tr key={s.card.id}>
                    <td>{s.card.title[rl]}<small>{DIR_NAMES[s.card.dir][rl]}</small></td>
                    <td>{s.sessions}</td>
                    <td>{pct(s.rate)}</td>
                    <td>{s.levelFrom === s.levelNow ? levelName(rl, s.levelNow) : `${levelName(rl, s.levelFrom)} → ${levelName(rl, s.levelNow)}`}</td>
                    <td>{s.earlyStops || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : <p>{tt('repEmpty')}</p>}

        {r.improved.length > 0 && (<><h2>{tt('repImproved')}</h2><ul>{r.improved.map((s) => <li key={s.card.id}>{s.card.title[rl]}: {levelName(rl, s.levelFrom)} → {levelName(rl, s.levelNow)}</li>)}</ul></>)}
        {r.struggling.length > 0 && (<><h2>{tt('repHard')}</h2><ul>{r.struggling.map((s) => <li key={s.card.id}>{s.card.title[rl]}: {pct(s.rate)}{s.earlyStops ? `, ${tt('repStopsShort').toLowerCase()} ${s.earlyStops}` : ''}</li>)}</ul></>)}

        <h2>{tt('repNotes')}</h2>
        <div className="rep-lines" aria-hidden><i /><i /><i /></div>

        <footer className="rep-foot">
          <p>{tt('repLevels')}</p>
          <p>{tt('disclaimer')}</p>
          <p>Shuaq, {dmy(today)}</p>
        </footer>
      </article>
    </main>
  );
}

