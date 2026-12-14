import { useMemo, useState } from 'react';
import { CARDS, cardById } from '../content/cards';
import { sheetForCard, type SheetId } from '../content/printables';
import { Lesson } from '../engines/tools';
import type { LessonConfig } from '../engines/tools';
import { DIR_NAMES, TYPE_NAMES, levelName, t, tp } from '../i18n';
import { fitsAge, isoDate, levelFor, maxLevel, weekDots, weekLesson } from '../program';
import { can, cardOpen } from '../access';
import { todayPlan } from '../goalProgram';
import { ProgramCard } from './ProgramScreen';
import { useStore } from '../store';
import { Icon } from '../ui/Icon';
import { DIR_STYLE, DirTile, Section, Segmented, TopBar } from '../ui/kit';
import { DIRS, type Card, type ChildProfile, type Dir, type Lang, type Level } from '../types';

const WEEKDAYS = { ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], kk: ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сн', 'Жс'] };

export const initialOf = (c: Pick<ChildProfile, 'name'> | null) => (c?.name.trim()[0] ?? '☀').toUpperCase();

function cardMeta(card: Card, lang: Lang) {
  // «Урок для родителя» уже говорит, для кого он, — без повтора «для родителя»
  if (card.minAge === 'parent') return card.type === 'lesson' ? TYPE_NAMES.lesson[lang] : `${TYPE_NAMES[card.type][lang]}, ${t(lang, 'forParent')}`;
  return `${TYPE_NAMES[card.type][lang]}, ${tp(lang, 'ageFrom', { n: card.minAge })}`;
}

/** Метка Plus у карточки: с замком, если Plus нет; на бете просто «Plus», чтобы мама знала, что входит в Plus. */
export function PlusTag({ card }: { card: Card }) {
  const { access } = useStore();
  if (card.access === 'free') return null;
  const open = cardOpen(card, access);
  return <span className={`plus-tag ${open ? '' : 'locked'}`}>{!open && <Icon name="lock" size={13} />}Plus</span>;
}

export function CardRow({ card, onOpen }: { card: Card; onOpen: () => void }) {
  const { lang } = useStore();
  return (
    <button className="card-row" onClick={onOpen}>
      <DirTile dir={card.dir} />
      <span className="card-main">
        <strong>{card.title[lang]}</strong>
        <small>{cardMeta(card, lang)}</small>
      </span>
      <PlusTag card={card} />
      <Icon name="chevron" size={20} />
    </button>
  );
}

function greeting(lang: Lang): string {
  const h = new Date().getHours();
  return t(lang, h < 12 ? 'greetMorning' : h < 18 ? 'greetDay' : 'greetEvening');
}

export function Today({ onPlay, onOpen, onProfile, onProgram, onPlus, onHelp }: { onPlay: (ids: string[]) => void; onOpen: (id: string) => void; onProfile: () => void; onProgram: () => void; onPlus: () => void; onHelp: () => void }) {
  const { lang, child, access } = useStore();
  if (!child) return null;
  const today = isoDate(new Date());
  const plan = todayPlan(child, CARDS, today, (c) => cardOpen(c, access), can('program', access));
  const doneToday = new Set(child.log.filter((s) => s.date === today && !s.stoppedEarly).map((s) => s.cardId));
  const doneN = plan.filter((id) => doneToday.has(id)).length;
  const allDone = doneN === plan.length;
  const lesson = weekLesson(CARDS, today);
  const dots = weekDots(child.log, today);
  const name = child.name.trim();

  return (
    <main className="screen">
      <div className="greet">
        <div>
          <small>{greeting(lang)}</small>
          <h1>{name || t(lang, 'today')}</h1>
        </div>
        <button className="avatar" onClick={onProfile} aria-label={t(lang, 'profile')}>{initialOf(child)}</button>
      </div>

      <section className="sunrise" aria-label={t(lang, 'todayPlan')}>
        <div className="sunrise-meta">
          <span><Icon name="clock" size={16} />~10 {t(lang, 'minutes')}</span>
          <span><Icon name="check" size={16} />{doneN}/{plan.length}</span>
        </div>
        <h2>{allDone ? t(lang, 'doneToday') : t(lang, 'todayPlan')}</h2>
        <ol className="path">
          {plan.map((id) => {
            const c = cardById(id)!;
            const done = doneToday.has(id);
            return (
              <li key={id} className={done ? 'done' : ''}>
                <button onClick={() => onOpen(id)}>
                  <DirTile dir={c.dir} />
                  <span className="card-main">
                    <strong>{c.title[lang]}</strong>
                    <small>{DIR_NAMES[c.dir][lang]}</small>
                  </span>
                  <span className="state">{done && <Icon name="check" size={16} />}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <button className="btn primary big" onClick={() => onPlay(allDone ? plan : plan.filter((id) => !doneToday.has(id)))}>
          <Icon name="play" size={20} />
          {allDone ? t(lang, 'again') : doneN > 0 ? t(lang, 'continueSession') : t(lang, 'startSession')}
        </button>
      </section>

      <ProgramCard onOpen={onProgram} onPlus={onPlus} />

      <Section title={t(lang, 'weekDots')}>
        <div className="week">
          {dots.map((d, k) => (
            <span key={d.date} className={`wd ${d.done ? 'on' : ''} ${d.date === today ? 'today' : ''}`}>
              <i>{d.done && <Icon name="today" size={18} />}</i>{WEEKDAYS[lang][k]}
            </span>
          ))}
        </div>
        <p className="week-note">{t(lang, 'weekNote')}</p>
      </Section>

      {lesson && (
        <Section title={t(lang, 'lessonOfWeek')}>
          <CardRow card={lesson} onOpen={() => onOpen(lesson.id)} />
        </Section>
      )}
      <button className="tools-link" onClick={onHelp}>
        <span className="row-ic"><Icon name="info" size={20} /></span>
        <span className="row-main">{t(lang, 'whatIf')}<small>{t(lang, 'whatIfHint')}</small></span>
        <Icon name="chevron" size={20} />
      </button>
      {child.ageGroup === '9-12' && <p className="note"><Icon name="info" size={18} />{t(lang, 'age912Note')}</p>}
    </main>
  );
}

const norm = (s: string) => s.toLocaleLowerCase('ru').replace(/ё/g, 'е');

export function Catalog({ onOpen, onTools }: { onOpen: (id: string) => void; onTools: () => void }) {
  const { lang, child } = useStore();
  const [dir, setDir] = useState<Dir | 'all'>('all');
  const [onlyAge, setOnlyAge] = useState(true);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const nq = norm(q.trim());
    return CARDS.filter((c) =>
      (dir === 'all' || c.dir === dir) &&
      (!onlyAge || !child || fitsAge(c, child.ageGroup)) &&
      (!nq || norm(c.title.ru).includes(nq) || norm(c.title.kk).includes(nq) || norm(c.goal[lang]).includes(nq)));
  }, [dir, onlyAge, child, q, lang]);
  const groups = DIRS.map((d) => [d, list.filter((c) => c.dir === d)] as const).filter(([, cs]) => cs.length);

  return (
    <main className="screen">
      <h1 style={{ paddingTop: 10 }}>{t(lang, 'catalog')}</h1>
      <button className="tools-link" onClick={onTools}>
        <span className="row-ic"><Icon name="home" size={20} /></span>
        <span className="row-main">{t(lang, 'homeTools')}<small>{t(lang, 'homeToolsHint')}</small></span>
        <Icon name="chevron" size={20} />
      </button>
      <div className="search">
        <Icon name="search" size={20} />
        <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(lang, 'searchPh')} aria-label={t(lang, 'searchPh')} />
      </div>
      <div className="chips-scroll">
        <button className={`chip ${dir === 'all' ? 'sel' : ''}`} onClick={() => setDir('all')}>{t(lang, 'all')}</button>
        {DIRS.map((d) => (
          <button key={d} className={`chip ${dir === d ? 'sel' : ''}`} onClick={() => setDir(d)}>
            <Icon name={DIR_STYLE[d].icon} size={18} />{DIR_NAMES[d][lang]}
          </button>
        ))}
      </div>
      {child && (
        <button className={`toggle-line ${onlyAge ? 'on' : ''}`} role="checkbox" aria-checked={onlyAge} onClick={() => setOnlyAge(!onlyAge)}>
          <span className="box"><Icon name="check" size={14} /></span>
          {tp(lang, 'fitsAgeToggle', { age: child.ageGroup.replace('-', '–') })}
        </button>
      )}
      {groups.length === 0 && <p className="empty">{t(lang, 'nothingFound')}</p>}
      {groups.map(([d, cs]) => (
        <div className="cat-group" key={d}>
          <div className="cat-head"><h2>{DIR_NAMES[d][lang]}</h2><small>{cs.length}</small></div>
          <div className="group list">
            {cs.map((c) => <CardRow key={c.id} card={c} onOpen={() => onOpen(c.id)} />)}
          </div>
        </div>
      ))}
    </main>
  );
}

export function CardDetail({ id, onBack, onPlay, onPlus, onPrint }: { id: string; onBack: () => void; onPlay: (ids: string[]) => void; onPlus: () => void; onPrint: (sheet: SheetId) => void }) {
  const { lang, child, updateChild, logSession, access } = useStore();
  const card = cardById(id);
  if (!card) return null;
  const locked = !cardOpen(card, access);
  const sheet = sheetForCard(card.id);
  const cur: Level = child ? levelFor(child, card) : 0;
  const setLevel = (l: Level) => child && updateChild(child.id, { levels: { ...child.levels, [card.id]: l } });
  const st = DIR_STYLE[card.dir];
  const guide: [string, string, string | undefined, boolean?][] = [
    ['target', t(lang, 'goal'), card.goal[lang]],
    ['book', t(lang, 'howTo'), card.parent[lang]],
    ['home', t(lang, 'transfer'), card.transfer?.[lang]],
    ['shield', t(lang, 'safety'), card.safety?.[lang], true],
  ];

  return (
    <main className="screen">
      <TopBar onBack={onBack} backLabel={t(lang, 'back')} />
      <div className="detail-hero" style={{ background: st.bg, color: st.fg }}>
        <DirTile dir={card.dir} size={52} />
        <h1 style={{ color: 'var(--ink)' }}>{card.title[lang]}</h1>
        <div className="tags">
          <span>{DIR_NAMES[card.dir][lang]}</span>
          <span>{cardMeta(card, lang)}</span>
          {card.access === 'paid' && <span>Plus</span>}
        </div>
      </div>
      {card.access === 'paid' && !locked && <p className="note ok"><Icon name="star" size={18} />{t(lang, 'plusCardOpenBeta')}</p>}
      {locked && <p className="note sun"><Icon name="lock" size={18} />{t(lang, 'plusCardLocked')}</p>}

      <div className="group" style={{ marginTop: 16 }}>
        {guide.filter(([, , text]) => text).map(([ic, title, text, warn]) => (
          <div key={title} className={`guide-item ${warn ? 'warn' : ''}`}>
            <span className="row-ic"><Icon name={ic} size={20} /></span>
            <div><h3>{title}</h3><p>{text}</p></div>
          </div>
        ))}
        {sheet && !locked && (
          <button className="row-item" onClick={() => (can('printables', access) ? onPrint(sheet.id) : onPlus())}>
            <span className="row-ic"><Icon name="book" size={20} /></span>
            <span className="row-main">{t(lang, 'printForHome')}<small>{sheet.hint[lang]}</small></span>
            {can('printables', access) ? <Icon name="chevron" size={20} /> : <span className="plus-tag locked"><Icon name="lock" size={13} />Plus</span>}
          </button>
        )}
      </div>

      {locked ? (
        <div className="sticky-cta">
          <button className="btn primary big" onClick={onPlus}><Icon name="star" size={20} />{t(lang, 'openInPlus')}</button>
        </div>
      ) : card.type === 'lesson' ? (
        <div className="group pad" style={{ marginTop: 16 }}>
          <Lesson config={card.levels[0] as LessonConfig} lang={lang} onDone={() => { logSession({ cardId: card.id, correct: 1, total: 1 }); onBack(); }} />
        </div>
      ) : (
        <>
          {maxLevel(card) > 0 && (
            <Section title={t(lang, 'level')}>
              <div className="level-pick">
                <small className="muted">{t(lang, 'levelHint')}</small>
                <Segmented value={cur} onChange={(l) => setLevel(l as Level)} options={Array.from({ length: maxLevel(card) + 1 }, (_, l) => [l as Level, levelName(lang, l)])} />
              </div>
            </Section>
          )}
          <div className="sticky-cta">
            <button className="btn primary big" onClick={() => onPlay([card.id])}><Icon name="play" size={20} />{t(lang, 'playWithChild')}</button>
          </div>
        </>
      )}
    </main>
  );
}
