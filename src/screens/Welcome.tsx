import { useState } from 'react';
import { t } from '../i18n';
import { useStore } from '../store';

export function Welcome() {
  const { lang, setSettings, giveConsent } = useStore();
  const [agree, setAgree] = useState(false);
  return (
    <main className="screen welcome">
      <div className="logo" aria-hidden>☀️</div>
      <h1>Shuaq</h1>
      <p className="tagline">{t(lang, 'appTagline')}</p>

      <div className="lang-switch" role="group" aria-label={t(lang, 'chooseLang')}>
        <button className={lang === 'kk' ? 'sel' : ''} onClick={() => setSettings({ uiLang: 'kk' })}>Қазақша</button>
        <button className={lang === 'ru' ? 'sel' : ''} onClick={() => setSettings({ uiLang: 'ru' })}>Русский</button>
      </div>

      <section className="card-box">
        <h2>{t(lang, 'welcomeTitle')}</h2>
        <p>{t(lang, 'welcomeText')}</p>
        <p className="muted">{t(lang, 'disclaimer')}</p>
        <p className="muted">{t(lang, 'privacy')}</p>
        <label className="consent">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>{t(lang, 'consent')}</span>
        </label>
      </section>

      <button className="btn primary big" disabled={!agree} onClick={giveConsent}>{t(lang, 'start')}</button>
    </main>
  );
}
