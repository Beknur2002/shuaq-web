import { useState } from 'react';
import { CARDS, cardById } from '../content/cards';
import { hasVoice } from '../feedback';
import { DIR_ICONS, DIR_NAMES, levelName, t } from '../i18n';
import { isoDate, levelFor, sessionsByDay } from '../program';
import { MAX_CHILDREN, useStore } from '../store';
import { DIRS, type AgeGroup, type Lang } from '../types';
import { downloadReminder } from './reminder';

export function Progress() {
  const { lang, child } = useStore();
  if (!child) return null;
  const today = isoDate(new Date());
  const days = sessionsByDay(child.log, today, 30);
  const peak = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((s, d) => s + d.count, 0);
  const doneCards = new Set(child.log.filter((s) => !s.stoppedEarly).map((s) => s.cardId));
  const tried = CARDS.filter((c) => c.type !== 'lesson' && child.log.some((s) => s.cardId === c.id));

  return (
    <main className="screen">
      <h1>{t(lang, 'progress')}</h1>
      {child.log.length === 0 ? <p className="muted">{t(lang, 'noData')}</p> : (
        <>
          <section className="card-box">
            <h2>{t(lang, 'sessions30')}: {total}</h2>
            <div className="bars" role="img" aria-label={`${t(lang, 'sessions30')}: ${total}`}>
              {days.map((d) => (
                <span key={d.date} className={d.date === today ? 'today' : ''} title={`${d.date}: ${d.count}`}>
                  <i style={{ height: `${(d.count / peak) * 100}%` }} />
                </span>
              ))}
            </div>
            <div className="bars-axis"><span>{days[0].date.slice(5).split('-').reverse().join('.')}</span><span>{today.slice(5).split('-').reverse().join('.')}</span></div>
          </section>

          <section className="card-box">
            <h2>{t(lang, 'cardsDone')}: {doneCards.size} / {CARDS.length}</h2>
            <h3>{t(lang, 'byDir')}</h3>
            <ul className="dir-list">
              {DIRS.map((d) => {
                const all = CARDS.filter((c) => c.dir === d);
                const n = all.filter((c) => doneCards.has(c.id)).length;
                return (
                  <li key={d}>
                    <span>{DIR_ICONS[d]} {DIR_NAMES[d][lang]}</span>
                    <span className="meter"><i style={{ width: `${(n / all.length) * 100}%` }} /></span>
                    <b>{n}/{all.length}</b>
                  </li>
                );
              })}
            </ul>
          </section>

          {tried.length > 0 && (
            <section className="card-box">
              <h3>{t(lang, 'levelsNow')}</h3>
              <ul className="dir-list">
                {tried.map((c) => (
                  <li key={c.id}><span>{c.title[lang]}</span><b>{levelName(lang, levelFor(child, cardById(c.id)!))}</b></li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}

export function Settings({ onAddChild, onPlus }: { onAddChild: () => void; onPlus: () => void }) {
  const { lang, state, child, setSettings, updateChild, setActiveChild, wipe } = useStore();
  const s = state.settings;
  const [confirm, setConfirm] = useState(false);
  const langBtns = (v: Lang, set: (l: Lang) => void) => (
    <div className="seg">
      <button className={v === 'kk' ? 'sel' : ''} onClick={() => set('kk')}>Қазақша</button>
      <button className={v === 'ru' ? 'sel' : ''} onClick={() => set('ru')}>Русский</button>
    </div>
  );
  const childLang = child?.childLang ?? lang;

  return (
    <main className="screen">
      <h1>{t(lang, 'settings')}</h1>

      <section className="card-box">
        <div className="set-row"><span>{t(lang, 'uiLang')}</span>{langBtns(s.uiLang, (l) => setSettings({ uiLang: l }))}</div>
        {child && <div className="set-row"><span>{t(lang, 'childLang')}</span>{langBtns(child.childLang, (l) => updateChild(child.id, { childLang: l }))}</div>}
        {child && (
          <div className="set-row">
            <span>{t(lang, 'ageGroup')}</span>
            <div className="seg">
              {(['3-5', '6-8', '9-12'] as AgeGroup[]).map((g) => (
                <button key={g} className={child.ageGroup === g ? 'sel' : ''} onClick={() => updateChild(child.id, { ageGroup: g })}>{g.replace('-', '–')}</button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="card-box">
        <label className="set-row"><span>{t(lang, 'sound')}</span><input type="checkbox" checked={s.sound} onChange={(e) => setSettings({ sound: e.target.checked })} /></label>
        <label className="set-row"><span>{t(lang, 'voice')}</span><input type="checkbox" checked={s.speech} onChange={(e) => setSettings({ speech: e.target.checked })} /></label>
        {!hasVoice(childLang) && <p className="note">{t(lang, 'voiceNote')}</p>}
        <label className="set-row"><span>{t(lang, 'reduceMotion')}</span><input type="checkbox" checked={s.reduceMotion} onChange={(e) => setSettings({ reduceMotion: e.target.checked })} /></label>
        <div className="set-row">
          <span>{t(lang, 'sessionLimit')}</span>
          <div className="seg">
            {([10, 15, 20] as const).map((m) => (
              <button key={m} className={s.sessionLimitMin === m ? 'sel' : ''} onClick={() => setSettings({ sessionLimitMin: m })}>{m} {t(lang, 'minutes')}</button>
            ))}
          </div>
        </div>
        <div className="set-row">
          <span>{t(lang, 'reminder')}</span>
          <div className="row">
            <input className="input time" type="time" value={s.reminderTime} onChange={(e) => setSettings({ reminderTime: e.target.value })} />
            <button className="btn small" onClick={() => downloadReminder(lang, s.reminderTime)}>📅</button>
          </div>
        </div>
      </section>

      <section className="card-box">
        <h3>{t(lang, 'children')}</h3>
        <div className="seg wrap">
          {state.children.map((c, k) => (
            <button key={c.id} className={child?.id === c.id ? 'sel' : ''} onClick={() => setActiveChild(c.id)}>{c.name || `#${k + 1}`}</button>
          ))}
        </div>
        {state.children.length < MAX_CHILDREN
          ? <button className="btn" onClick={onAddChild}>+ {t(lang, 'addChild')}</button>
          : <p className="muted">{t(lang, 'maxChildren')}</p>}
      </section>

      <section className="card-box">
        <button className="btn" onClick={onPlus}>⭐ {t(lang, 'subscription')}</button>
      </section>

      <section className="card-box">
        <p className="muted">{t(lang, 'privacy')}</p>
        <button className={`btn danger ${confirm ? 'armed' : ''}`} onClick={() => (confirm ? wipe() : setConfirm(true))}>
          {confirm ? t(lang, 'deleteConfirm') : t(lang, 'deleteAll')}
        </button>
      </section>
      <p className="muted center small">Shuaq · beta 0.1 · {t(lang, 'disclaimer')}</p>
    </main>
  );
}

export function Plus({ onBack }: { onBack: () => void }) {
  const { lang } = useStore();
  return (
    <main className="screen">
      <button className="btn ghost back" onClick={onBack}>← {t(lang, 'back')}</button>
      <div className="plus-hero">
        <span className="big-e">⭐</span>
        <h1>{t(lang, 'plusTitle')}</h1>
        <p>{t(lang, 'plusText')}</p>
      </div>
      <section className="card-box">
        <div className="price-row"><span>{t(lang, 'priceMonth')}</span><button className="btn" disabled>{t(lang, 'payInDev')}</button></div>
        <div className="price-row"><span>{t(lang, 'priceYear')}</span><button className="btn" disabled>{t(lang, 'payInDev')}</button></div>
      </section>
      <p className="note">🛠️ <b>{t(lang, 'payInDev')}.</b> {t(lang, 'payInDevText')}</p>
    </main>
  );
}
