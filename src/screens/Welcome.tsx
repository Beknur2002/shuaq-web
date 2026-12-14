import { useState } from 'react';
import { t, type UIKey } from '../i18n';
import { useStore } from '../store';
import { Icon } from '../ui/Icon';
import { Mark, Segmented } from '../ui/kit';
import type { Lang } from '../types';

const PROMISES: [string, UIKey, UIKey][] = [
  ['clock', 'promise1Title', 'promise1Text'],
  ['heart', 'promise2Title', 'promise2Text'],
  ['book', 'promise3Title', 'promise3Text'],
];

export function Welcome() {
  const { lang, setSettings, giveConsent } = useStore();
  const [agree, setAgree] = useState(false);
  return (
    <main className="screen welcome">
      <div className="welcome-top">
        <span className="wordmark"><Mark size={36} />Shuaq</span>
        <Segmented<Lang> value={lang} label={t(lang, 'chooseLang')} onChange={(l) => setSettings({ uiLang: l })} options={[['kk', 'Қаз'], ['ru', 'Рус']]} />
      </div>

      <div className="welcome-hero">
        <h1>{t(lang, 'welcomeHeadline')}</h1>
        <p>{t(lang, 'welcomeSub')}</p>
      </div>

      <ul className="promises">
        {PROMISES.map(([ic, title, text]) => (
          <li key={title}>
            <span><Icon name={ic} size={22} /></span>
            <span><b>{t(lang, title)}</b><small>{t(lang, text)}</small></span>
          </li>
        ))}
      </ul>

      <div className="welcome-foot">
        <label className="consent">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>{t(lang, 'consent')}</span>
        </label>
        <details className="fine">
          <summary><Icon name="info" size={18} />{t(lang, 'importantToKnow')}</summary>
          <p>{t(lang, 'disclaimer')}</p>
          <p>{t(lang, 'privacy')}</p>
        </details>
        <button className="btn primary big" disabled={!agree} onClick={giveConsent}>{t(lang, 'start')}</button>
      </div>
    </main>
  );
}
