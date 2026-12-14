import { useState } from 'react';
import { hasVoice } from '../feedback';
import { DIR_NAMES, t, tp, type UIKey } from '../i18n';
import { BETA_ALL_OPEN, childLimit, isPlus, type Access } from '../access';
import { ALWAYS_FREE, COMPARE } from '../content/plus';
import { useStore } from '../store';
import { Icon } from '../ui/Icon';
import { Mark, Section, Segmented, Toggle, TopBar } from '../ui/kit';
import type { AgeGroup, Lang } from '../types';
import { initialOf } from './Main';
import { downloadReminder } from './reminder';

const ddmm = (iso: string) => iso.slice(5).split('-').reverse().join('.');


const SPEECH: Record<string, UIKey> = { none: 'speechNone', words: 'speechWords', phrases: 'speechPhrases', fluent: 'speechFluent' };

export function Profile({ onAddChild, onEdit, onPlus, onTools, onHelp }: { onAddChild: () => void; onEdit: () => void; onPlus: () => void; onTools: () => void; onHelp: () => void }) {
  const { lang, state, child, setSettings, updateChild, setActiveChild, wipe, access } = useStore();
  const limit = childLimit(access);
  const canAdd = state.children.length < limit;
  const s = state.settings;
  const [confirm, setConfirm] = useState(false);
  const childLang = child?.childLang ?? lang;
  const langOpts: [Lang, string][] = [['kk', 'Қазақша'], ['ru', 'Русский']];

  return (
    <main className="screen">
      <h1 style={{ paddingTop: 10 }}>{t(lang, 'profile')}</h1>

      {child && (
        <div className="group" style={{ marginTop: 12 }}>
          <div className="kid">
            <span className="avatar big">{initialOf(child)}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1>{child.name.trim() || t(lang, 'childNoName')}</h1>
              <small>{tp(lang, 'ageYears', { age: child.ageGroup.replace('-', '–') })}</small>
            </div>
          </div>
          <div className="facts" style={{ borderTop: 'none' }}>
            <span>{t(lang, SPEECH[child.speech])}</span>
            {child.focus.map((d) => <span key={d}>{DIR_NAMES[d][lang]}</span>)}
          </div>
          <div className="kids-switch" style={{ borderTop: 'none' }}>
            {state.children.length > 1 && state.children.map((c, k) => (
              <button key={c.id} className={child.id === c.id ? 'sel' : ''} onClick={() => setActiveChild(c.id)} aria-pressed={child.id === c.id}>
                <span className="avatar">{initialOf(c)}</span>{c.name.trim() || `#${k + 1}`}
              </button>
            ))}
            {/* лимит детей — «момент нужды» Plus: кнопка ведёт на страницу Plus, а не исчезает */}
            <button className="add" onClick={canAdd ? onAddChild : onPlus}>
              <Icon name={canAdd ? 'plus' : 'lock'} size={18} />{t(lang, 'addChild')}{!canAdd && <span className="plus-tag locked">Plus</span>}
            </button>
          </div>
          <button className="row-item" onClick={onEdit}>
            <span className="row-ic"><Icon name="edit" size={20} /></span>
            <span className="row-main">{t(lang, 'editProfile')}<small>{t(lang, 'editProfileHint')}</small></span>
            <Icon name="chevron" size={20} />
          </button>
        </div>
      )}

      <Section title={t(lang, 'sectionSession')}>
        <Toggle icon="sound" label={t(lang, 'sound')} hint={t(lang, 'soundHint')} checked={s.sound} onChange={(v) => setSettings({ sound: v })} />
        <Toggle icon="voice" label={t(lang, 'voice')} hint={hasVoice(childLang) ? t(lang, 'voiceHint') : t(lang, 'voiceNote')} checked={s.speech} onChange={(v) => setSettings({ speech: v })} />
        <Toggle icon="motion" label={t(lang, 'reduceMotion')} hint={t(lang, 'motionHint')} checked={s.reduceMotion} onChange={(v) => setSettings({ reduceMotion: v })} />
        <div className="row-item col">
          <span className="row-ic"><Icon name="clock" size={20} /></span>
          <span className="row-main">{t(lang, 'sessionLimit')}<small>{t(lang, 'limitHint')}</small></span>
          <Segmented value={s.sessionLimitMin} onChange={(m) => setSettings({ sessionLimitMin: m })} options={([10, 15, 20] as const).map((m) => [m, `${m} ${t(lang, 'minutes')}`])} />
        </div>
        <div className="row-item">
          <span className="row-ic"><Icon name="bell" size={20} /></span>
          <span className="row-main">{t(lang, 'reminder')}</span>
          <input className="input time" type="time" value={s.reminderTime} onChange={(e) => setSettings({ reminderTime: e.target.value })} aria-label={t(lang, 'reminder')} />
          <button className="icon-btn" onClick={() => downloadReminder(lang, s.reminderTime)} aria-label={t(lang, 'addToCalendar')}><Icon name="calendar" size={20} /></button>
        </div>
      </Section>

      <Section title={t(lang, 'sectionLang')}>
        <div className="row-item col">
          <span className="row-ic"><Icon name="globe" size={20} /></span>
          <span className="row-main">{t(lang, 'uiLang')}</span>
          <Segmented<Lang> value={s.uiLang} onChange={(l) => setSettings({ uiLang: l })} options={langOpts} />
        </div>
        {child && (
          <div className="row-item col">
            <span className="row-ic"><Icon name="voice" size={20} /></span>
            <span className="row-main">{t(lang, 'childLang')}</span>
            <Segmented<Lang> value={child.childLang} onChange={(l) => updateChild(child.id, { childLang: l })} options={langOpts} />
          </div>
        )}
        {child && (
          <div className="row-item col">
            <span className="row-ic"><Icon name="profile" size={20} /></span>
            <span className="row-main">{t(lang, 'ageGroup')}</span>
            <Segmented<AgeGroup> value={child.ageGroup} onChange={(g) => updateChild(child.id, { ageGroup: g })} options={(['3-5', '6-8', '9-12'] as AgeGroup[]).map((g) => [g, g.replace('-', '–')])} />
          </div>
        )}
      </Section>

      <Section>
        <button className="row-item" onClick={onHelp}>
          <span className="row-ic"><Icon name="book" size={20} /></span>
          <span className="row-main">{t(lang, 'helpTitle')}<small>{t(lang, 'helpHint')}</small></span>
          <Icon name="chevron" size={20} />
        </button>
        <button className="row-item" onClick={onTools}>
          <span className="row-ic"><Icon name="home" size={20} /></span>
          <span className="row-main">{t(lang, 'homeTools')}<small>{t(lang, 'homeToolsHint')}</small></span>
          <Icon name="chevron" size={20} />
        </button>
        <button className="row-item" onClick={onPlus}>
          <span className="row-ic" style={{ background: 'var(--sun-soft)', color: '#9a6a12' }}><Icon name="star" size={20} /></span>
          <span className="row-main">Shuaq Plus<small>{plusStatus(lang, access)}</small></span>
          <Icon name="chevron" size={20} />
        </button>
      </Section>

      <Section title={t(lang, 'sectionData')}>
        <div className="row-item">
          <span className="row-ic"><Icon name="shield" size={20} /></span>
          <span className="row-main"><small style={{ color: 'var(--ink)' }}>{t(lang, 'privacy')}</small></span>
        </div>
        <button className="row-item danger" onClick={() => (confirm ? wipe() : setConfirm(true))}>
          <span className="row-ic"><Icon name="trash" size={20} /></span>
          <span className="row-main">{confirm ? t(lang, 'deleteConfirm') : t(lang, 'deleteAll')}</span>
        </button>
      </Section>
      <p className="foot-meta">Shuaq beta 0.2<br />{t(lang, 'disclaimer')}<br />{t(lang, 'creditsPics')}</p>
    </main>
  );
}

/** Строка статуса Plus для профиля. */
function plusStatus(lang: Lang, a: Access): string {
  if (BETA_ALL_OPEN) return t(lang, 'openInBetaLong');
  if (!isPlus(a)) return t(lang, 'statusFree');
  return a.until ? tp(lang, 'statusPlusUntil', { date: ddmm(a.until.slice(0, 10)) }) : t(lang, 'statusPlus');
}

const WAITLIST_URL: string | undefined = import.meta.env?.VITE_PLUS_WAITLIST_URL || undefined;

export function Plus({ onBack }: { onBack: () => void }) {
  const { lang, access } = useStore();
  const active = isPlus(access);
  return (
    <main className="screen">
      <TopBar onBack={onBack} backLabel={t(lang, 'back')} />
      <div className="plus-hero">
        <Mark size={72} />
        <h1>{t(lang, 'plusTitle')}</h1>
        <p className="muted">{t(lang, 'plusFormula')}</p>
      </div>

      {BETA_ALL_OPEN
        ? <p className="note ok"><Icon name="heart" size={18} /><span><b>{t(lang, 'openInBetaLong')}.</b> {t(lang, 'payInDevText')}</span></p>
        : active && <p className="note ok"><Icon name="check" size={18} /><span>{plusStatus(lang, access)}</span></p>}

      <Section title={t(lang, 'compareTitle')}>
        <div className="cmp-head"><span /><span>{t(lang, 'cmpFree')}</span><span>Plus</span></div>
        {COMPARE.map((r) => (
          <div className="cmp-row" key={r.title.ru}>
            <div className="cmp-title"><span className="row-ic"><Icon name={r.icon} size={18} /></span>{r.title[lang]}</div>
            <div className="cmp-free">{r.free ? r.free[lang] : <span className="dash">—</span>}</div>
            <div className="cmp-plus">{r.plus[lang]}{r.soon && <span className="badge sun">{t(lang, 'soon')}</span>}</div>
          </div>
        ))}
      </Section>

      <Section title={t(lang, 'alwaysFreeTitle')}>
        <ul className="perks">
          {ALWAYS_FREE.map((x) => <li key={x.ru}><Icon name="shield" size={20} />{x[lang]}</li>)}
        </ul>
      </Section>

      <Section title={t(lang, 'pricesTitle')}>
        <div className="price-row"><span>{t(lang, 'priceMonth')}</span><button className="btn small" disabled>{t(lang, 'payInDev')}</button></div>
        <div className="price-row"><span>{t(lang, 'priceYear')}</span><button className="btn small" disabled>{t(lang, 'payInDev')}</button></div>
      </Section>
      {WAITLIST_URL && (
        <a className="btn primary big" href={WAITLIST_URL} target="_blank" rel="noopener noreferrer"><Icon name="bell" size={20} />{t(lang, 'wantPlus')}</a>
      )}
      <p className="foot-meta">{t(lang, 'plusHonest')}</p>
    </main>
  );
}
