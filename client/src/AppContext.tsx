import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import { api } from './api';
import type { Snapshot, Rank, Reward, RankInfo, Profile, AppState } from './types';

interface Toast { id: number; msg: string; xp?: number | null; }
interface LevelUp { rank: Rank; reward: Reward | null; }

interface XpLike {
  xpDelta?: number; levelUp?: Rank | null; reward?: Reward | null;
  profile?: Profile; state?: AppState; rankInfo?: RankInfo; ranks?: Rank[];
}

interface Ctx {
  ready: boolean;
  profile: Profile | null;
  state: AppState | null;
  rankInfo: RankInfo | null;
  ranks: Rank[];
  xp: number;
  streak: number;
  route: string;
  go: (r: string) => void;
  pushToast: (msg: string, xp?: number | null) => void;
  applyResult: (resp: XpLike, msg?: string | null) => void;
  setSnapshot: (s: Snapshot) => void;
  refresh: () => Promise<void>;
  levelUp: LevelUp | null;
  clearLevelUp: () => void;
}

const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

function ls<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v == null ? fallback : (JSON.parse(v) as T); }
  catch { return fallback; }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [route, setRoute] = useState<string>(() => ls('summit_route', 'dashboard'));
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [levelUp, setLevelUp] = useState<LevelUp | null>(null);
  const toastId = useRef(0);

  const refresh = useCallback(async () => {
    const s = await api.state();
    setSnap(s);
  }, []);

  useEffect(() => { refresh().finally(() => setReady(true)); }, [refresh]);
  useEffect(() => { localStorage.setItem('summit_route', JSON.stringify(route)); }, [route]);

  const go = useCallback((r: string) => setRoute(r), []);

  const pushToast = useCallback((msg: string, xp?: number | null) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg, xp }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const setSnapshot = useCallback((s: Snapshot) => setSnap(s), []);

  const applyResult = useCallback((resp: XpLike, msg?: string | null) => {
    if (resp.profile && resp.state && resp.rankInfo && resp.ranks) {
      setSnap({ profile: resp.profile, state: resp.state, rankInfo: resp.rankInfo, ranks: resp.ranks });
    }
    if (typeof resp.xpDelta === 'number' && msg !== null) {
      pushToast(msg || (resp.xpDelta >= 0 ? 'XP მოპოვებულია!' : 'XP დაკარგე'), resp.xpDelta);
    }
    if (resp.levelUp) {
      setTimeout(() => setLevelUp({ rank: resp.levelUp as Rank, reward: resp.reward ?? null }), 350);
    }
  }, [pushToast]);

  const value: Ctx = {
    ready,
    profile: snap?.profile ?? null,
    state: snap?.state ?? null,
    rankInfo: snap?.rankInfo ?? null,
    ranks: snap?.ranks ?? [],
    xp: snap?.state.xp ?? 0,
    streak: snap?.state.streak ?? 0,
    route, go, pushToast, applyResult, setSnapshot, refresh,
    levelUp, clearLevelUp: () => setLevelUp(null),
  };

  return (
    <AppCtx.Provider value={value}>
      {children}
      <Toasts items={toasts} />
    </AppCtx.Provider>
  );
}

/* ---------- Toasts (from design app.jsx) ---------- */
import { Icon } from './components';
function Toasts({ items }: { items: Toast[] }) {
  return (
    <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', zIndex: 200, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
      {items.map((t) => (
        <div key={t.id} className="pop-in" style={{
          display: 'flex', alignItems: 'center', gap: 10, padding: '12px 18px', borderRadius: 14,
          background: 'var(--bg-3)', border: '1px solid var(--border-strong)', boxShadow: 'var(--shadow-lg)',
          fontWeight: 600, fontSize: 14.5, whiteSpace: 'nowrap',
        }}>
          <span style={{ display: 'grid', placeItems: 'center', width: 26, height: 26, borderRadius: 8, background: (t.xp ?? 0) < 0 ? 'rgba(240,100,100,.18)' : 'var(--accent-soft)', color: (t.xp ?? 0) < 0 ? 'var(--danger)' : 'var(--accent)' }}>
            <Icon name={(t.xp ?? 0) < 0 ? 'arrowRight' : 'zap'} style={{ width: 15, height: 15 }} />
          </span>
          {t.msg}
          {t.xp != null && <span className={'pill xp-tag' + (t.xp < 0 ? ' neg' : '')} style={{ marginLeft: 2 }}>{t.xp < 0 ? '−' : '+'}{Math.abs(t.xp)} XP</span>}
        </div>
      ))}
    </div>
  );
}
