import { useMemo, useState } from 'react';
import { CARDS, cardById } from '../content/cards';
import { Lesson } from '../engines/tools';
import type { LessonConfig } from '../engines/tools';
import { DIR_ICONS, DIR_NAMES, TYPE_NAMES, levelName, t } from '../i18n';
import { dailyPlan, fitsAge, isoDate, levelFor, maxLevel, weekDots, weekLesson } from '../program';
import { useStore } from '../store';
import { DIRS, type Card, type Dir, type Level } from '../types';

const WEEKDAYS = { ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], kk: ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сн', 'Жс'] };

export function Badge({ card }: { card: Card }) {
  const { lang } = useStore();
  return card.access === 'free'
    ? <span className="badge free">{t(lang, 'free')}</span>
    : <span className="badge plus" title={t(lang, 'openInBeta')}>⭐ {t(lang, 'plus')}</span>;
}

function CardRow({ card, onOpen, done }: { card: Card; onOpen: () => void; done?: boolean }) {
  const { lang } = useStore();
  return (
    <button className={`card-row ${done ? 'done' : ''}`} onClick={onOpen}>
      <span className="card-icon">{DIR_ICONS[card.dir]}</span>
      <span className="card-main">
        <strong>{card.title[lang]}</strong>
        <small>{TYPE_NAMES[card.type][lang]} · {card.minAge === 'parent' ? t(lang, 'forParent') : `${card.minAge}+`}</small>
      </span>
      {done ? <span className="check">✓</span> : <Badge card={card} />}
    </button>
  );
}

export function Today({ onPlay, onOpen }: { onPlay: (ids: string[]) => void; onOpen: (id: string) => void }) {
  const { lang, child } = useStore();
  const today = isoDate(new Date());
  if (!child) return null;
  const plan = dailyPlan(child, CARDS, today);
  const doneToday = new Set(child.log.filter((s) => s.date === today && !s.stoppedEarly).map((s) => s.cardId));
  const allDone = plan.every((id) => doneToday.has(id));
  const lesson = weekLesson(CARDS, today);
  const dots = weekDots(child.log, today);
  return (
    <main className="screen">
      <h1>{t(lang, 'hello')}{child.name ? `, ${child.name}` : ''}!</h1>

      <section className="card-box">
        <h2>{t(lang, 'todayPlan')} · ~10 {t(lang, 'minutes')}</h2>
        <div className="list">
          {plan.map((id) => {
            const c = cardById(id)!;
            return <CardRow key={id} card={c} done={doneToday.has(id)} onOpen={() => onOpen(id)} />;
          })}
        </div>
        {allDone && <p className="note ok">{t(lang, 'doneToday')}</p>}
        <button className="btn primary big" onClick={() => onPlay(allDone ? plan : plan.filter((id) => !doneToday.has(id)))}>{allDone ? t(lang, 'again') : t(lang, 'startSession')}</button>
      </section>

      <section className="card-box">
        <h2>{t(lang, 'weekDots')}</h2>
        <div className="week">
          {dots.map((d, k) => (
            <span key={d.date} className={`wd ${d.done ? 'on' : ''} ${d.date === today ? 'today' : ''}`}>
              <i />{WEEKDAYS[lang][k]}
            </span>
          ))}
        </div>
      </section>

      {lesson && (
        <section className="card-box">
          <h2>{t(lang, 'lessonOfWeek')}</h2>
          <CardRow card={lesson} onOpen={() => onOpen(lesson.id)} />
        </section>
      )}
      {child.ageGroup === '9-12' && <p className="note">{t(lang, 'age912Note')}</p>}
    </main>
  );
}

export function Catalog({ onOpen }: { onOpen: (id: string) => void }) {
  const { lang, child } = useStore();
  const [dir, setDir] = useState<Dir | 'all'>('all');
  const [onlyAge, setOnlyAge] = useState(true);
  const list = useMemo(
    () => CARDS.filter((c) => (dir === 'all' || c.dir === dir) && (!onlyAge || !child || fitsAge(c, child.ageGroup))),
    [dir, onlyAge, child],
  );
  return (
    <main className="screen">
      <h1>{t(lang, 'catalog')}</h1>
      <div className="chips-scroll">
        <button className={`chip ${dir === 'all' ? 'sel' : ''}`} onClick={() => setDir('all')}>{t(lang, 'all')}</button>
        {DIRS.map((d) => (
          <button key={d} className={`chip ${dir === d ? 'sel' : ''}`} onClick={() => setDir(d)}>{DIR_ICONS[d]} {DIR_NAMES[d][lang]}</button>
        ))}
      </div>
      {child && (
        <label className="toggle-line">
          <input type="checkbox" checked={onlyAge} onChange={(e) => setOnlyAge(e.target.checked)} />
          {t(lang, 'ageGroup')}: {child.ageGroup.replace('-', '–')}
        </label>
      )}
      <div className="list">
        {list.map((c) => <CardRow key={c.id} card={c} onOpen={() => onOpen(c.id)} />)}
      </div>
    </main>
  );
}

export function CardDetail({ id, onBack, onPlay }: { id: string; onBack: () => void; onPlay: (ids: string[]) => void }) {
  const { lang, child, updateChild, logSession } = useStore();
  const card = cardById(id);
  if (!card) return null;
  const cur: Level = child ? levelFor(child, card) : 0;
  const setLevel = (l: Level) => child && updateChild(child.id, { levels: { ...child.levels, [card.id]: l } });

  return (
    <main className="screen">
      <button className="btn ghost back" onClick={onBack}>← {t(lang, 'back')}</button>
      <div className="detail-head">
        <span className="card-icon big">{DIR_ICONS[card.dir]}</span>
        <div>
          <h1>{card.title[lang]}</h1>
          <p className="muted">{DIR_NAMES[card.dir][lang]} · {TYPE_NAMES[card.type][lang]} · <Badge card={card} /></p>
        </div>
      </div>
      {card.access === 'paid' && <p className="note">⭐ {t(lang, 'openInBeta')}</p>}

      <section className="card-box">
        <h3>{t(lang, 'goal')}</h3>
        <p>{card.goal[lang]}</p>
        <h3>{t(lang, 'howTo')}</h3>
        <p>{card.parent[lang]}</p>
        {card.transfer && (<><h3>{t(lang, 'transfer')}</h3><p>{card.transfer[lang]}</p></>)}
        {card.safety && (<><h3>⚠️ {t(lang, 'safety')}</h3><p>{card.safety[lang]}</p></>)}
      </section>

      {card.type === 'lesson' ? (
        <section className="card-box">
          <Lesson config={card.levels[0] as LessonConfig} lang={lang} onDone={() => { logSession({ cardId: card.id, correct: 1, total: 1 }); onBack(); }} />
        </section>
      ) : (
        <>
          {maxLevel(card) > 0 && (
            <div className="level-pick">
              <span>{t(lang, 'level')}:</span>
              {Array.from({ length: maxLevel(card) + 1 }, (_, l) => (
                <button key={l} className={`chip ${cur === l ? 'sel' : ''}`} onClick={() => setLevel(l as Level)}>{levelName(lang, l)}</button>
              ))}
            </div>
          )}
          <button className="btn primary big" onClick={() => onPlay([card.id])}>{t(lang, 'playWithChild')}</button>
        </>
      )}
    </main>
  );
}
