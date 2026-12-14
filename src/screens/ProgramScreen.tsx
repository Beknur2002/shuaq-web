import { useState } from 'react';
import { can, cardOpen } from '../access';
import { CARDS } from '../content/cards';
import { PROGRAM_WEEKS, WEEK_TARGET_DAYS, programWeek, startProgram, weekCards, weekDaysDone, weekGoal } from '../goalProgram';
import { DIR_NAMES, t, tp } from '../i18n';
import { isoDate } from '../program';
import { useStore } from '../store';
import { Icon } from '../ui/Icon';
import { DIR_STYLE, DirTile, Section, TopBar } from '../ui/kit';
import type { GoalProgram, Lang } from '../types';

function WeekDays({ done }: { done: number }) {
  return (
    <span className="wk-days" aria-hidden>
      {Array.from({ length: WEEK_TARGET_DAYS }, (_, i) => <i key={i} className={i < done ? 'on' : ''} />)}
    </span>
  );
}

/** Карточка программы на «Сегодня»: начать программу или текущая неделя. Без Plus — тизер (не чаще раза в неделю). */
export function ProgramCard({ onOpen, onPlus }: { onOpen: () => void; onPlus: () => void }) {
  const { lang, child, access, updateChild } = useStore();
  if (!child) return null;
  const today = isoDate(new Date());

  if (!can('program', access)) {
    // ненавязчиво: только по понедельникам
    if (new Date().getDay() !== 1) return null;
    return (
      <button className="note sun plus-nudge" onClick={onPlus}>
        <Icon name="target" size={18} /><span>{t(lang, 'programTeaser')}</span><Icon name="chevron" size={18} />
      </button>
    );
  }

  const p = child.program;
  const k = p ? programWeek(p, today) : PROGRAM_WEEKS;
  if (!p || k >= PROGRAM_WEEKS)
    return (
      <section className="prog-card start">
        <div className="prog-ic"><Icon name="target" size={22} /></div>
        <div className="prog-main">
          <strong>{p ? t(lang, 'programDone') : t(lang, 'programTitle')}</strong>
          <small>{p ? t(lang, 'programDoneText') : t(lang, 'programPitch')}</small>
          <div className="row" style={{ justifyContent: 'flex-start', marginTop: 10 }}>
            <button className="btn quiet small" onClick={() => { updateChild(child.id, { program: startProgram(child, today) }); onOpen(); }}>
              {p ? t(lang, 'programNew') : t(lang, 'programStart')}
            </button>
            {p && <button className="btn ghost small" onClick={onOpen}>{t(lang, 'programResults')}</button>}
          </div>
        </div>
      </section>
    );

  const { dir, goal } = weekGoal(p, k);
  const st = dir ? DIR_STYLE[dir] : null;
  return (
    <button className="prog-card" onClick={onOpen}>
      <div className="prog-ic" style={st ? { background: st.bg, color: st.fg } : undefined}><Icon name={st?.icon ?? 'sparkle'} size={22} /></div>
      <div className="prog-main">
        <small>{tp(lang, 'programWeekOf', { n: k + 1 })}</small>
        <strong>{goal.title[lang]}</strong>
        <span className="prog-foot"><WeekDays done={weekDaysDone(child.log, p, k)} />{t(lang, 'programTodayHint')}</span>
      </div>
      <Icon name="chevron" size={20} />
    </button>
  );
}

function weekLabel(lang: Lang, p: GoalProgram, k: number) {
  const { dir } = weekGoal(p, k);
  return dir ? DIR_NAMES[dir][lang] : t(lang, 'programReview');
}

export function ProgramScreen({ onBack, onOpenCard, onToday }: { onBack: () => void; onOpenCard: (id: string) => void; onToday: () => void }) {
  const { lang, child, access, updateChild } = useStore();
  const today = isoDate(new Date());
  const p = child?.program;
  const current = p ? Math.min(programWeek(p, today), PROGRAM_WEEKS - 1) : 0;
  const finished = p ? programWeek(p, today) >= PROGRAM_WEEKS : false;
  const [sel, setSel] = useState(current);
  const [confirmRestart, setConfirmRestart] = useState(false);
  if (!child || !p) return null;

  const restart = () => updateChild(child.id, { program: startProgram(child, today) });
  const { dir, goal } = weekGoal(p, sel);
  const cards = weekCards(child, CARDS, p, sel, (c) => cardOpen(c, access));
  const done = weekDaysDone(child.log, p, sel);
  const isNow = sel === current && !finished;

  return (
    <main className="screen">
      <TopBar onBack={onBack} backLabel={t(lang, 'back')} title={t(lang, 'programTitle')} />

      <div className="prog-weeks" role="tablist">
        {Array.from({ length: PROGRAM_WEEKS }, (_, k) => {
          const past = finished || k < current;
          return (
            <button key={k} role="tab" aria-selected={sel === k} className={`${sel === k ? 'sel' : ''} ${past ? 'past' : ''} ${k === current && !finished ? 'now' : ''}`} onClick={() => setSel(k)}>
              <b>{k + 1}</b>
              <small>{weekLabel(lang, p, k)}</small>
            </button>
          );
        })}
      </div>

      <div className="prog-goal" style={dir ? { background: DIR_STYLE[dir].bg } : undefined}>
        <small>{tp(lang, 'programWeekOf', { n: sel + 1 })} {isNow && <span className="badge sun">{t(lang, 'programNow')}</span>}</small>
        <h1>{goal.title[lang]}</h1>
        <div className="prog-row"><Icon name="target" size={18} /><span><b>{t(lang, 'programWatch')}.</b> {goal.watch[lang]}</span></div>
        <div className="prog-row"><Icon name="home" size={18} /><span><b>{t(lang, 'programLife')}.</b> {goal.life[lang]}</span></div>
      </div>

      {(isNow || sel < current || finished) && (
        <div className="group" style={{ marginTop: 14 }}>
          <div className="row-item">
            <span className="row-ic"><Icon name="calendar" size={20} /></span>
            <span className="row-main">{tp(lang, 'programDays', { n: Math.min(done, 7), t: WEEK_TARGET_DAYS })}<small>{t(lang, 'programDaysHint')}</small></span>
            <WeekDays done={done} />
          </div>
        </div>
      )}

      <Section title={t(lang, 'programCards')}>
        {cards.map((c) => (
          <button key={c.id} className="card-row" onClick={() => onOpenCard(c.id)}>
            <DirTile dir={c.dir} />
            <span className="card-main"><strong>{c.title[lang]}</strong><small>{c.goal[lang]}</small></span>
            <Icon name="chevron" size={20} />
          </button>
        ))}
      </Section>

      {isNow && <button className="btn primary big" onClick={onToday}><Icon name="play" size={20} />{t(lang, 'todayPlan')}</button>}
      {finished && <button className="btn primary big" onClick={restart}>{t(lang, 'programNew')}</button>}
      {!finished && (
        // перезапуск сбрасывает недели — подтверждаем вторым нажатием
        <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => (confirmRestart ? (restart(), setSel(0), setConfirmRestart(false)) : setConfirmRestart(true))}>
          {confirmRestart ? t(lang, 'programRestartConfirm') : t(lang, 'programRestart')}
        </button>
      )}
      <p className="note"><Icon name="info" size={18} />{t(lang, 'programNote')}</p>
    </main>
  );
}

