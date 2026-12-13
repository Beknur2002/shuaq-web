import { useState } from 'react';
import { t } from './i18n';
import { Plus, Progress, Settings } from './screens/Account';
import { CardDetail, Catalog, Today } from './screens/Main';
import { Onboarding } from './screens/Onboarding';
import { Play } from './screens/Play';
import { Welcome } from './screens/Welcome';
import { StoreProvider, useStore } from './store';
import { dailyPlan, isoDate } from './program';
import { CARDS } from './content/cards';

type Tab = 'today' | 'catalog' | 'progress' | 'settings';
type Route =
  | { name: 'tab'; tab: Tab }
  | { name: 'card'; id: string; from: Tab }
  | { name: 'play'; ids: string[]; back: Route }
  | { name: 'addChild' }
  | { name: 'plus' };

function Shell() {
  const { state, lang, child } = useStore();
  const [route, setRoute] = useState<Route>({ name: 'tab', tab: 'today' });

  if (!state.consentAt) return <Welcome />;
  if (!child)
    return (
      <Onboarding
        isFirst
        onFinish={(startNow) => setRoute(startNow ? { name: 'play', ids: [], back: { name: 'tab', tab: 'today' } } : { name: 'tab', tab: 'today' })}
      />
    );

  if (route.name === 'play') {
    // пустой список = «первое занятие» сразу после онбординга: берём план на сегодня
    const ids = route.ids.length ? route.ids : dailyPlan(child, CARDS, isoDate(new Date()));
    return <Play ids={ids} onExit={() => setRoute(route.back)} />;
  }
  if (route.name === 'addChild')
    return <Onboarding isFirst={false} onFinish={() => setRoute({ name: 'tab', tab: 'today' })} />;

  const tab: Tab = route.name === 'tab' ? route.tab : route.name === 'card' ? route.from : 'settings';
  const open = (id: string) => setRoute({ name: 'card', id, from: tab });

  let body;
  if (route.name === 'card')
    body = <CardDetail id={route.id} onBack={() => setRoute({ name: 'tab', tab: route.from })} onPlay={(ids) => setRoute({ name: 'play', ids, back: route })} />;
  else if (route.name === 'plus') body = <Plus onBack={() => setRoute({ name: 'tab', tab: 'settings' })} />;
  else if (tab === 'today') body = <Today onOpen={open} onPlay={(ids) => setRoute({ name: 'play', ids, back: route })} />;
  else if (tab === 'catalog') body = <Catalog onOpen={open} />;
  else if (tab === 'progress') body = <Progress />;
  else body = <Settings onAddChild={() => setRoute({ name: 'addChild' })} onPlus={() => setRoute({ name: 'plus' })} />;

  const tabs: [Tab, string, 'today' | 'catalog' | 'progress' | 'settings'][] = [
    ['today', '☀️', 'today'],
    ['catalog', '🧩', 'catalog'],
    ['progress', '📈', 'progress'],
    ['settings', '⚙️', 'settings'],
  ];
  return (
    <div className="app">
      {body}
      <nav className="tabbar">
        {tabs.map(([k, icon, label]) => (
          <button key={k} className={tab === k ? 'sel' : ''} onClick={() => setRoute({ name: 'tab', tab: k })}>
            <span>{icon}</span>
            <small>{t(lang, label)}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
