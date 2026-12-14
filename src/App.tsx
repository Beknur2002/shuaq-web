import { t } from './i18n';
import { Plus, Profile } from './screens/Account';
import { Progress, Report } from './screens/ProgressScreen';
import { CardDetail, Catalog, Today } from './screens/Main';
import { Onboarding } from './screens/Onboarding';
import { Play } from './screens/Play';
import { Welcome } from './screens/Welcome';
import { StoreProvider, useStore } from './store';
import { HOME, useNav, type Tab } from './nav';
import { isoDate } from './program';
import { CARDS } from './content/cards';
import { Icon } from './ui/Icon';
import { can, cardOpen } from './access';
import { todayPlan } from './goalProgram';
import { ProgramScreen } from './screens/ProgramScreen';
import { HomeTools, PrintSheet } from './screens/HomeTools';
import { CourseScreen, HelpHub, SituationScreen } from './screens/ParentHelp';

const TABS: [Tab, string, 'today' | 'catalog' | 'progress' | 'profile'][] = [
  ['today', 'today', 'today'],
  ['catalog', 'cards', 'catalog'],
  ['progress', 'progress', 'progress'],
  ['profile', 'profile', 'profile'],
];

function Shell() {
  const { state, lang, child, access } = useStore();
  const nav = useNav();
  const { route } = nav;

  if (!state.consentAt) return <Welcome />;
  if (!child)
    return <Onboarding isFirst onFinish={(startNow) => (startNow ? nav.go({ name: 'play', ids: [], back: HOME }) : nav.replace(HOME))} />;

  if (route.name === 'play') {
    const open = (c: (typeof CARDS)[number]) => cardOpen(c, access);
    // пустой список → план на сегодня; закрытые карточки в занятие не попадают ни при каком пути
    const ids = (route.ids.length ? route.ids : todayPlan(child, CARDS, isoDate(new Date()), open, can('program', access)))
      .filter((id) => CARDS.some((c) => c.id === id && open(c)));
    return <Play ids={ids} onExit={nav.exitPlay} />;
  }
  if (route.name === 'addChild') return <Onboarding isFirst={false} onCancel={nav.back} onFinish={() => nav.replace(HOME)} />;
  if (route.name === 'editChild') return <Onboarding isFirst={false} initial={child} onCancel={nav.back} onFinish={nav.back} />;

  const tab: Tab = route.name === 'tab' ? route.tab : route.name === 'card' ? route.from : route.name === 'program' || route.name === 'help' || route.name === 'situation' || route.name === 'course' ? 'today' : route.name === 'report' ? 'progress' : 'profile';
  const open = (id: string) => nav.go({ name: 'card', id, from: tab });
  const play = (ids: string[]) => nav.go({ name: 'play', ids, back: route });

  let body;
  if (route.name === 'card') body = <CardDetail key={route.id} id={route.id} onBack={nav.back} onPlay={play} onPlus={() => nav.go({ name: 'plus' })} onPrint={(sheet) => nav.go({ name: 'print', sheet })} />;
  else if (route.name === 'plus') body = <Plus onBack={nav.back} />;
  else if (route.name === 'report') body = <Report onBack={nav.back} />;
  else if (route.name === 'help') body = <HelpHub onBack={nav.back} onSituation={(id) => nav.go({ name: 'situation', id })} onCourse={(id) => nav.go({ name: 'course', id })} onOpenCard={(id) => nav.go({ name: 'card', id, from: 'today' })} />;
  else if (route.name === 'situation') body = <SituationScreen key={route.id} id={route.id} onBack={nav.back} onOpenCard={(id) => nav.go({ name: 'card', id, from: 'today' })} onPrint={(sheet) => nav.go({ name: 'print', sheet })} onPlus={() => nav.go({ name: 'plus' })} />;
  else if (route.name === 'course') body = <CourseScreen key={route.id} id={route.id} onBack={nav.back} onPlus={() => nav.go({ name: 'plus' })} />;
  else if (route.name === 'tools') body = <HomeTools onBack={nav.back} onPrint={(sheet) => nav.go({ name: 'print', sheet })} onPlus={() => nav.go({ name: 'plus' })} />;
  else if (route.name === 'print') body = <PrintSheet key={route.sheet} id={route.sheet} onBack={nav.back} onPlus={() => nav.go({ name: 'plus' })} onTools={() => nav.go({ name: 'tools' })} />;
  else if (route.name === 'program') body = <ProgramScreen onBack={nav.back} onOpenCard={(id) => nav.go({ name: 'card', id, from: 'today' })} onToday={() => nav.tab('today')} />;
  else if (tab === 'today') body = <Today onOpen={open} onPlay={play} onProfile={() => nav.tab('profile')} onProgram={() => nav.go({ name: 'program' })} onPlus={() => nav.go({ name: 'plus' })} onHelp={() => nav.go({ name: 'help' })} />;
  else if (tab === 'catalog') body = <Catalog onOpen={open} onTools={() => nav.go({ name: 'tools' })} />;
  else if (tab === 'progress') body = <Progress onToday={() => nav.tab('today')} onPlus={() => nav.go({ name: 'plus' })} onReport={() => nav.go({ name: 'report' })} />;
  else body = <Profile onAddChild={() => nav.go({ name: 'addChild' })} onEdit={() => nav.go({ name: 'editChild' })} onPlus={() => nav.go({ name: 'plus' })} onTools={() => nav.go({ name: 'tools' })} onHelp={() => nav.go({ name: 'help' })} />;

  return (
    <div className="app">
      {body}
      <nav className="tabbar" aria-label="Shuaq">
        {TABS.map(([k, icon, label]) => (
          <button key={k} className={tab === k ? 'sel' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => nav.tab(k)}>
            <Icon name={icon} size={24} />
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
