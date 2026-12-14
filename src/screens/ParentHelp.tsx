import { can } from '../access';
import { CARDS, cardById } from '../content/cards';
import { COURSES, courseById } from '../content/courses';
import type { SheetId } from '../content/printables';
import { sheetById } from '../content/printables';
import { SITUATIONS, situationById } from '../content/situations';
import { t, tp } from '../i18n';
import { useStore } from '../store';
import { Icon } from '../ui/Icon';
import { Section, TopBar } from '../ui/kit';
import { CardRow } from './Main';

const PlusLock = () => <span className="plus-tag locked"><Icon name="lock" size={13} />Plus</span>;

/** Помощь родителю: «Что делать, если…», мини-курсы, уроки. */
export function HelpHub({ onBack, onSituation, onCourse, onOpenCard }: {
  onBack: () => void; onSituation: (id: string) => void; onCourse: (id: string) => void; onOpenCard: (id: string) => void;
}) {
  const { lang, child, access } = useStore();
  const plus = can('courses', access);
  const lessons = CARDS.filter((c) => c.type === 'lesson');

  return (
    <main className="screen">
      <TopBar onBack={onBack} backLabel={t(lang, 'back')} title={t(lang, 'helpTitle')} />

      <Section title={t(lang, 'whatIf')}>
        {SITUATIONS.map((s) => (
          <button key={s.id} className="row-item" onClick={() => onSituation(s.id)}>
            <span className="row-ic"><Icon name={s.icon} size={20} /></span>
            <span className="row-main">{s.title[lang]}</span>
            {s.free || plus ? <Icon name="chevron" size={20} /> : <PlusLock />}
          </button>
        ))}
      </Section>

      <Section title={t(lang, 'coursesTitle')}>
        {COURSES.map((c) => {
          const done = child?.courses?.[c.id]?.length ?? 0;
          return (
            <button key={c.id} className="row-item" onClick={() => onCourse(c.id)}>
              <span className="row-ic"><Icon name={c.icon} size={20} /></span>
              <span className="row-main">{c.title[lang]}<small>{plus && done ? tp(lang, 'courseProgress', { n: done, t: c.steps.length }) : c.who[lang]}</small></span>
              {plus ? <Icon name="chevron" size={20} /> : <PlusLock />}
            </button>
          );
        })}
      </Section>

      <Section title={t(lang, 'lessonsTitle')}>
        {lessons.map((c) => <CardRow key={c.id} card={c} onOpen={() => onOpenCard(c.id)} />)}
      </Section>
      <p className="note"><Icon name="info" size={18} />{t(lang, 'helpDisclaimer')}</p>
    </main>
  );
}

function Locked({ title, onBack, onPlus }: { title: string; onBack: () => void; onPlus: () => void }) {
  const { lang } = useStore();
  return (
    <main className="screen">
      <TopBar onBack={onBack} backLabel={t(lang, 'back')} />
      <h1>{title}</h1>
      <p className="note sun"><Icon name="lock" size={18} />{t(lang, 'helpLocked')}</p>
      <button className="btn primary big" onClick={onPlus}><Icon name="star" size={20} />{t(lang, 'openInPlus')}</button>
    </main>
  );
}

export function SituationScreen({ id, onBack, onOpenCard, onPrint, onPlus }: {
  id: string; onBack: () => void; onOpenCard: (id: string) => void; onPrint: (s: SheetId) => void; onPlus: () => void;
}) {
  const { lang, access } = useStore();
  const s = situationById(id);
  if (!s) return null;
  if (!s.free && !can('courses', access)) return <Locked title={s.title[lang]} onBack={onBack} onPlus={onPlus} />;
  const sheet = s.sheet ? sheetById(s.sheet) : undefined;
  const cards = (s.cards ?? []).map(cardById).filter((c) => !!c);

  return (
    <main className="screen">
      <TopBar onBack={onBack} backLabel={t(lang, 'back')} />
      <div className="sit-hero">
        <span className="row-ic"><Icon name={s.icon} size={22} /></span>
        <h1>{s.title[lang]}</h1>
      </div>

      <div className="group sit-block now">
        <h2>{t(lang, 'sitNow')}</h2>
        <ol>{s.now.map((x, k) => <li key={k}>{x[lang]}</li>)}</ol>
      </div>
      <div className="group sit-block avoid">
        <h2>{t(lang, 'sitAvoid')}</h2>
        <ul>{s.avoid.map((x, k) => <li key={k}>{x[lang]}</li>)}</ul>
      </div>
      <div className="group sit-block">
        <h2>{t(lang, 'sitLater')}</h2>
        <ul>{s.later.map((x, k) => <li key={k}>{x[lang]}</li>)}</ul>
      </div>
      <div className="group warn-box">
        <div className="guide-item warn">
          <span className="row-ic"><Icon name="shield" size={20} /></span>
          <div><h3>{t(lang, 'sitSpecialist')}</h3><p>{s.specialist[lang]}</p></div>
        </div>
      </div>

      {(cards.length > 0 || sheet) && (
        <Section title={t(lang, 'sitHelps')}>
          {cards.map((c) => <CardRow key={c.id} card={c} onOpen={() => onOpenCard(c.id)} />)}
          {sheet && (
            <button className="row-item" onClick={() => (can('printables', access) ? onPrint(sheet.id) : onPlus())}>
              <span className="row-ic"><Icon name="book" size={20} /></span>
              <span className="row-main">{sheet.title[lang]}<small>{t(lang, 'printForHome')}</small></span>
              {can('printables', access) ? <Icon name="chevron" size={20} /> : <PlusLock />}
            </button>
          )}
        </Section>
      )}
      <p className="note"><Icon name="info" size={18} />{t(lang, 'sitEmergency')}</p>
    </main>
  );
}

export function CourseScreen({ id, onBack, onPlus }: { id: string; onBack: () => void; onPlus: () => void }) {
  const { lang, child, access, updateChild } = useStore();
  const c = courseById(id);
  if (!c || !child) return null;
  if (!can('courses', access)) return <Locked title={c.title[lang]} onBack={onBack} onPlus={onPlus} />;
  const done = child.courses?.[c.id] ?? [];
  const next = c.steps.findIndex((_, k) => !done.includes(k));
  const toggle = (k: number) =>
    updateChild(child.id, { courses: { ...child.courses, [c.id]: done.includes(k) ? done.filter((x) => x !== k) : [...done, k].sort((a, b) => a - b) } });

  return (
    <main className="screen">
      <TopBar onBack={onBack} backLabel={t(lang, 'back')} />
      <div className="sit-hero">
        <span className="row-ic"><Icon name={c.icon} size={22} /></span>
        <h1>{c.title[lang]}</h1>
      </div>
      <p>{c.goal[lang]}</p>
      <p className="muted">{c.who[lang]}. {t(lang, 'coursePace')}</p>
      <div className="meter" style={{ margin: '8px 0 4px' }}><i style={{ width: `${(done.length / c.steps.length) * 100}%`, background: 'var(--sage)' }} /></div>
      <small className="muted">{tp(lang, 'courseProgress', { n: done.length, t: c.steps.length })}</small>

      {c.steps.map((s, k) => {
        const isDone = done.includes(k);
        return (
          <div key={k} className={`group course-step ${isDone ? 'done' : ''} ${k === next ? 'next' : ''}`}>
            <h2><span className="course-n">{isDone ? '✓' : k + 1}</span>{s.title[lang]}</h2>
            <p>{s.text[lang]}</p>
            <p className="course-task"><b>{t(lang, 'courseTask')}.</b> {s.task[lang]}</p>
            <button className={`btn ${isDone ? 'ghost' : 'quiet'} small`} aria-pressed={isDone} onClick={() => toggle(k)}>
              {isDone ? t(lang, 'courseUndo') : t(lang, 'courseDone')}
            </button>
          </div>
        );
      })}
      {next === -1 && <p className="note ok"><Icon name="star" size={18} />{t(lang, 'courseFinished')}</p>}
    </main>
  );
}
