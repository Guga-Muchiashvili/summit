import { useEffect, useRef } from 'react';
import { useApp } from './AppContext';
import { Sidebar, TopBar, Icon, RankGlyph, Confetti } from './components';
import type { Rank, Reward } from './types';

import { Dashboard } from './screens/Dashboard';
import { Calendar } from './screens/Calendar';
import { Goals } from './screens/Goals';
import { Challenge } from './screens/Challenge';
import { Learning } from './screens/Learning';
import { Quiz } from './screens/Quiz';
import { Ranks } from './screens/Ranks';
import { Stats } from './screens/Stats';
import { Profile } from './screens/Profile';

const ROUTE_META: Record<string, { title: string; sub: string }> = {
  dashboard: { title: 'მთავარი', sub: 'შენი დღევანდელი აღმასვლა' },
  calendar: { title: 'კალენდარი', sub: 'კვირის გეგმა · Google Calendar' },
  goals: { title: 'მიზნები', sub: '3 თვე → თვე → კვირა → დღე' },
  challenge: { title: 'დღის გამოწვევა', sub: 'ისწავლე და მიიღე XP' },
  learning: { title: 'სასწავლო კურსი', sub: 'შენი ცოდნის დონეები' },
  quiz: { title: 'ვიქტორინა', sub: 'შეამოწმე შენი ცოდნა' },
  ranks: { title: 'რანგი და ჯილდოები', sub: 'XP, რანგები და ნამდვილი ჯილდოები' },
  stats: { title: 'სტატისტიკა', sub: 'პროგრესი დროში' },
  profile: { title: 'პროფილი', sub: 'ანგარიში და პარამეტრები' },
};

const SCREENS: Record<string, () => JSX.Element> = {
  dashboard: Dashboard, calendar: Calendar, goals: Goals, challenge: Challenge,
  learning: Learning, quiz: Quiz, ranks: Ranks, stats: Stats, profile: Profile,
};

export function App() {
  const { ready, route, go, profile, rankInfo, streak, xp, levelUp, clearLevelUp } = useApp();
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (contentRef.current) contentRef.current.scrollTop = 0; }, [route]);

  if (!ready || !profile || !rankInfo) {
    return (
      <>
        <div className="app-bg" />
        <div className="loading-wrap"><div className="spinner" /></div>
      </>
    );
  }

  const Screen = SCREENS[route] ?? Dashboard;
  const meta = ROUTE_META[route] ?? ROUTE_META.dashboard;

  return (
    <>
      <div className="app-bg" />
      <div className="shell">
        <Sidebar route={route} go={go} rankInfo={rankInfo} profile={profile} xp={xp} />
        <div className="main">
          <TopBar title={meta.title} sub={meta.sub} rankInfo={rankInfo} streak={streak} />
          <div className="content" ref={contentRef}>
            <div className="content-inner">
              <Screen />
            </div>
          </div>
        </div>
      </div>
      {levelUp && <LevelUpModal rank={levelUp.rank} reward={levelUp.reward} onClose={clearLevelUp} />}
    </>
  );
}

function LevelUpModal({ rank, reward, onClose }: { rank: Rank; reward: Reward | null; onClose: () => void }) {
  return (
    <div className="modal-scrim" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <Confetti n={60} />
        <div className="modal-badge" style={{ position: 'relative', zIndex: 1, background: 'transparent', boxShadow: 'none' }}>
          <RankGlyph rank={rank} size={96} />
        </div>
        <div className="pill" style={{ background: 'var(--accent-soft)', color: 'var(--accent)', margin: '0 auto 12px', position: 'relative', zIndex: 1 }}>
          <Icon name="arrowUp" style={{ width: 13, height: 13 }} />ახალი რანგი
        </div>
        <h1 style={{ fontSize: 30, fontWeight: 700, position: 'relative', zIndex: 1 }}>{rank.name}!</h1>
        <p className="muted" style={{ margin: '8px 0 18px', position: 'relative', zIndex: 1 }}>
          გილოცავ — ახალ რანგს მიაღწიე! 🎉
        </p>
        {reward && (
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 14, justifyContent: 'center', background: 'var(--bg-1)', border: '1px solid var(--border-strong)', borderRadius: 16, padding: '14px 18px', marginBottom: 20 }}>
            <div className="reward-emoji" style={{ width: 48, height: 48, fontSize: 24 }}>{reward.emoji}</div>
            <div style={{ textAlign: 'left' }}>
              <div className="muted tiny" style={{ fontWeight: 700, color: 'var(--gold)' }}>გაიხსნა ჯილდო 🎁</div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{reward.title}</div>
              {reward.sub && <div className="muted tiny">{reward.sub}</div>}
            </div>
          </div>
        )}
        <button className="btn btn-primary btn-lg btn-block" style={{ position: 'relative', zIndex: 1 }} onClick={onClose}>გასაგებია</button>
      </div>
    </div>
  );
}
