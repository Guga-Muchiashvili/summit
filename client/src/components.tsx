import { useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { Category, RankInfo, Rank, Profile } from './types';

/* ---------- Icon set (from design components.jsx) ---------- */
export const PATHS: Record<string, string> = {
  home: 'M3 10.5 12 3l9 7.5M5 9.5V21h5v-6h4v6h5V9.5',
  calendar: 'M3 8h18M7 3v4m10-4v4M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  target: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
  bolt: 'M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5ZM4 20.5A2.5 2.5 0 0 0 6.5 23H20',
  trophy: 'M8 21h8m-4-4v4m-5-17h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a3 3 0 0 0 3 3m10-5h3v2a3 3 0 0 1-3 3',
  chart: 'M4 20V4m0 16h16M8 16v-5m4 5V8m4 8v-3',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8.4-3a8.4 8.4 0 0 0-.1-1.3l2-1.6-2-3.4-2.4 1a8 8 0 0 0-2.2-1.3L15.3 2h-4l-.4 2.6a8 8 0 0 0-2.2 1.3l-2.4-1-2 3.4 2 1.6a8.4 8.4 0 0 0 0 2.6l-2 1.6 2 3.4 2.4-1a8 8 0 0 0 2.2 1.3l.4 2.6h4l.4-2.6a8 8 0 0 0 2.2-1.3l2.4 1 2-3.4-2-1.6c.06-.43.1-.86.1-1.3Z',
  flame: 'M12 22c4 0 7-2.8 7-7 0-3-1.6-5-3-6.5-.5 1.8-1.5 2.5-2.5 2.5 0-2-1-5-4-7 .5 4-2.5 5.5-3.5 8.5-.6 1.7-1 3 0 5 .8 1.6 3 4.5 6 4.5Z',
  check: 'M5 13l4 4L19 7',
  plus: 'M12 5v14M5 12h14',
  chevron: 'M9 6l6 6-6 6',
  star: 'M12 3l2.6 6.3 6.8.5-5.2 4.4 1.7 6.6L12 17.8 6.1 21.3l1.7-6.6L2.6 9.8l6.8-.5L12 3Z',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z',
  play: 'M7 5v14l11-7L7 5Z',
  x: 'M6 6l12 12M18 6 6 18',
  arrowRight: 'M5 12h14m-6-6 6 6-6 6',
  arrowUp: 'M12 19V5m-6 6 6-6 6 6',
  bell: 'M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Zm3 10a3 3 0 0 0 6 0',
  shield: 'M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6l8-3Z',
  diamond: 'M6 3h12l3 5-9 13L3 8l3-5Zm-3 5h18M9 3l-3 5 6 13m3-18 3 5-6 13',
  run: 'M13 4a2 2 0 1 0 0-.01M9 21l2-5 3-2-1-5-4 2-2 4m6 1 2 3 3 1m-9-5-3-1',
  coins: 'M8 8m-5 0a5 2.5 0 1 0 10 0a5 2.5 0 1 0-10 0M3 8v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V8M11 14.5V18c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-6c0-1.4-2.2-2.5-5-2.5-1.2 0-2.3.2-3.2.5',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z',
  brain: 'M9 4a3 3 0 0 0-3 3 3 3 0 0 0-1 5.8V15a3 3 0 0 0 4 2.8M15 4a3 3 0 0 1 3 3 3 3 0 0 1 1 5.8V15a3 3 0 0 1-4 2.8M9 4a2.5 2.5 0 0 1 3 0m0 0a2.5 2.5 0 0 1 3 0M12 4v14',
  calc: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm2 4h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01',
  chat: 'M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V5Z',
  pen: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4ZM14 6l4 4',
  camera: 'M4 8a2 2 0 0 1 2-2h2l1.5-2h5L18 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8Zm10 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  columns: 'M4 4h16v16H4V4Zm5 0v16m6-16v16',
  clock: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 2',
  google: 'M21 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.1a4.4 4.4 0 0 1-1.9 2.9v2.4h3.1c1.8-1.7 2.7-4.1 2.7-7.1Z|M12 21c2.4 0 4.5-.8 6-2.2l-3.1-2.4c-.8.6-1.9.9-2.9.9-2.3 0-4.2-1.5-4.9-3.6H3.9v2.5A9 9 0 0 0 12 21Z|M7.1 13.7a5.4 5.4 0 0 1 0-3.4V7.8H3.9a9 9 0 0 0 0 8.4l3.2-2.5Z|M12 6.6c1.3 0 2.5.5 3.4 1.3l2.6-2.6A9 9 0 0 0 3.9 7.8l3.2 2.5C7.8 8.1 9.7 6.6 12 6.6Z',
  zap: 'M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z',
  layers: 'M12 3 3 8l9 5 9-5-9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5',
  trend: 'M3 17l6-6 4 4 8-8m0 0h-5m5 0v5',
  refresh: 'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16m0 5v-5h5',
  trash: 'M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m2 0v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7',
  edit: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4ZM14 6l4 4',
};

export function Icon({ name, className, style }: { name: string; className?: string; style?: CSSProperties }) {
  const d = PATHS[name];
  if (!d) return null;
  const parts = d.split('|');
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      {parts.map((p, i) => <path key={i} d={p} />)}
    </svg>
  );
}

export function RankGlyph({ rank, size = 30 }: { rank: Rank; size?: number }) {
  const fill = rank.color;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      {rank.icon === 'diamond'
        ? <path d="M6 3h12l3 5-9 13L3 8l3-5Z" fill={fill} stroke="rgba(0,0,0,0.2)" strokeWidth={0.6} />
        : <path d="M12 2.5l8 3v6c0 4.7-3.3 8.1-8 9.3-4.7-1.2-8-4.6-8-9.3v-6l8-3Z" fill={fill} stroke="rgba(0,0,0,0.2)" strokeWidth={0.6} />}
      <path d="M12 7l1.5 3.6L17 11l-2.7 2.4 1 3.6L12 15l-3.3 2 1-3.6L7 11l3.5-.4L12 7Z" fill="rgba(255,255,255,0.85)" />
    </svg>
  );
}

export function Ring({ pct, size = 120, stroke = 11, color = 'var(--accent)', track = 'var(--bg-4)', children, gradient = true }: {
  pct: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode; gradient?: boolean;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c - (Math.min(100, pct) / 100) * c;
  const gid = useRef('rg' + Math.random().toString(36).slice(2)).current;
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {gradient && (
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ff8c42" />
              <stop offset="100%" stopColor="#f25c54" />
            </linearGradient>
          </defs>
        )}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={gradient ? `url(#${gid})` : color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={off}
          style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}

export function Confetti({ n = 40 }: { n?: number }) {
  const colors = ['#ff8c42', '#f25c54', '#f7c84a', '#4ec77f', '#38cfe0', '#b794f6'];
  const bits = Array.from({ length: n }, (_, i) => ({
    left: Math.random() * 100, delay: Math.random() * 0.5,
    dur: 1.6 + Math.random() * 1.4, color: colors[i % colors.length], rot: Math.random() * 360,
  }));
  return (
    <div className="burst" aria-hidden="true">
      {bits.map((b, i) => (
        <span key={i} className="confetti" style={{
          left: b.left + '%', background: b.color,
          animationDuration: b.dur + 's', animationDelay: b.delay + 's',
          transform: `rotate(${b.rot}deg)`,
        }} />
      ))}
    </div>
  );
}

/* ---------- Category meta ---------- */
export const CATS: Record<Category, { name: string; raw: string }> = {
  lesson: { name: 'გაკვეთილი', raw: '#b794f6' },
  physical: { name: 'ფიზიკური', raw: '#4ec77f' },
  work: { name: 'სამუშაო', raw: '#6aa8ff' },
  study: { name: 'სწავლა', raw: '#f7c84a' },
  reading: { name: 'კითხვა', raw: '#38cfe0' },
  skill: { name: 'უნარი', raw: '#f57fb3' },
  challenge: { name: 'გამოწვევა', raw: '#ff8c42' },
  free: { name: 'თავისუფალი', raw: '#8b8275' },
};
export const catColor = (c: Category) => CATS[c]?.raw ?? '#888';
export const catName = (c: Category) => CATS[c]?.name ?? c;

/* ---------- Primitives ---------- */
export function Card({ children, className = '', style, ...rest }: { children: ReactNode; className?: string; style?: CSSProperties } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={'card ' + className} style={style} {...rest}>{children}</div>;
}
export function CardHead({ icon, title, action }: { icon?: string; title: string; action?: ReactNode }) {
  return (
    <div className="card-h">
      {icon && <Icon name={icon} className="ic" />}
      <h3>{title}</h3>
      {action && <div className="more">{action}</div>}
    </div>
  );
}
export function XPTag({ value, neg }: { value: number; neg?: boolean }) {
  return <span className={'pill xp-tag' + (neg ? ' neg' : '')}>{neg ? '−' : '+'}{Math.abs(value)} XP</span>;
}
export function Check({ done, onClick }: { done: boolean; onClick?: () => void }) {
  return <button className={'check' + (done ? ' done' : '')} onClick={onClick}><Icon name="check" /></button>;
}
export function Loading() {
  return <div className="loading-wrap"><div className="spinner" /></div>;
}

/* ---------- Sidebar ---------- */
export const NAV = [
  { group: 'მთავარი', items: [
    { id: 'dashboard', label: 'მთავარი', icon: 'home' },
    { id: 'calendar', label: 'კალენდარი', icon: 'calendar' },
    { id: 'goals', label: 'მიზნები', icon: 'target' },
  ]},
  { group: 'დღევანდელი', items: [
    { id: 'challenge', label: 'გამოწვევა', icon: 'bolt', badge: '1' },
    { id: 'learning', label: 'სასწავლო კურსი', icon: 'book' },
  ]},
  { group: 'პროგრესი', items: [
    { id: 'ranks', label: 'რანგი და ჯილდოები', icon: 'trophy' },
    { id: 'stats', label: 'სტატისტიკა', icon: 'chart' },
    { id: 'profile', label: 'პროფილი', icon: 'settings' },
  ]},
] as const;

export function Sidebar({ route, go, rankInfo, profile, xp }: {
  route: string; go: (r: string) => void; rankInfo: RankInfo; profile: Profile; xp: number;
}) {
  return (
    <aside className="sidebar">
      <div className="brand" onClick={() => go('dashboard')} style={{ cursor: 'pointer' }}>
        <div className="brand-mark">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
            <path d="M3 19h18L14 6l-3.5 6-2-3L3 19Z" fill="rgba(255,255,255,0.25)" />
          </svg>
        </div>
        <div>
          <div className="brand-name">მწვერვალი</div>
          <div className="brand-sub">შენი ყოველდღიური აღმასვლა</div>
        </div>
      </div>
      {NAV.map((grp) => (
        <div key={grp.group}>
          <div className="nav-group-label">{grp.group}</div>
          {grp.items.map((it) => (
            <button key={it.id} className={'nav-item' + (route === it.id ? ' active' : '')} onClick={() => go(it.id)}>
              <Icon name={it.icon} />
              <span>{it.label}</span>
              {'badge' in it && it.badge && <span className="nav-badge">{it.badge}</span>}
            </button>
          ))}
        </div>
      ))}
      <div className="nav-spacer" />
      <div className="sidebar-user" onClick={() => go('profile')}>
        <div className="avatar">{profile.initials}</div>
        <div className="meta">
          <div className="nm">{profile.name}</div>
          <div className="rk">{rankInfo.cur.name} · {xp.toLocaleString('ka-GE')} XP</div>
        </div>
      </div>
    </aside>
  );
}

export function TopBar({ title, sub, rankInfo, streak }: { title: string; sub?: string; rankInfo: RankInfo; streak: number }) {
  return (
    <header className="topbar">
      <div className="topbar-title">
        {title}
        {sub && <div className="sub">{sub}</div>}
      </div>
      <div className="topbar-spacer" />
      <div className="rank-pill">
        <RankGlyph rank={rankInfo.cur} size={30} />
        <div className="rank-meta">
          <div className="lbl"><span>{rankInfo.cur.name}</span>
            {rankInfo.next && <span>→ <b>{rankInfo.next.name}</b></span>}
          </div>
          <div className="xp-track"><div className="xp-fill" style={{ width: rankInfo.pct + '%' }} /></div>
        </div>
        <span className="xp-num">{rankInfo.next ? rankInfo.toNext.toLocaleString('ka-GE') + ' XP' : 'MAX'}</span>
      </div>
      <div className="streak-chip">
        <Icon name="flame" className="flame" style={{ color: 'var(--flame)' }} />
        <span>{streak}</span>
      </div>
      <button className="icon-btn"><Icon name="bell" /><span className="dot-badge" /></button>
    </header>
  );
}
