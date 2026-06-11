import { useFetch } from '../hooks';
import { api } from '../api';
import { Icon, Ring, Card, CardHead, Loading } from '../components';

export function Stats() {
  const { data, loading } = useFetch(() => api.stats(), []);
  if (loading || !data) return <Loading />;

  const hist: { d: string; xp: number }[] = data.xpHistory;
  const maxXP = Math.max(1, ...hist.map((h) => h.xp));
  const W = 640, H = 180, pad = 8;
  const pts = hist.map((h, i) => {
    const x = pad + (i / (hist.length - 1)) * (W - pad * 2);
    const y = H - pad - (h.xp / maxXP) * (H - pad * 2);
    return [x, y] as const;
  });
  const linePath = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const areaPath = linePath + ` L${pts[pts.length - 1][0].toFixed(1)} ${H} L${pts[0][0].toFixed(1)} ${H} Z`;

  const heat: number[] = data.heatmap;
  const heatColor = (v: number) => ['var(--bg-3)', 'rgba(255,140,66,0.35)', 'rgba(255,140,66,0.65)', 'var(--accent-2)'][v];

  const tiles = [
    { l: 'სულ XP', v: data.tiles.totalXp.toLocaleString('ka-GE'), ic: 'zap', c: 'var(--xp)' },
    { l: 'ამ კვირას', v: '+' + data.tiles.weekTotal, ic: 'trend', c: 'var(--success)' },
    { l: 'საშ. დღეში', v: data.tiles.avg + ' XP', ic: 'chart', c: 'var(--cat-reading)' },
    { l: 'მიმდინ. სტრიკი', v: data.tiles.streak + ' დღე', ic: 'flame', c: 'var(--flame)' },
  ];

  return (
    <div className="screen-enter">
      <div className="page-head"><h1>სტატისტიკა</h1><p>შენი პროგრესი ერთ შეხედვაში</p></div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 20 }}>
        {tiles.map((t, i) => (
          <div className="stat-tile" key={i}>
            <div className="ic" style={{ background: `color-mix(in srgb, ${t.c} 16%, transparent)`, color: t.c }}><Icon name={t.ic} style={{ width: 20, height: 20 }} /></div>
            <div className="v">{t.v}</div><div className="l">{t.l}</div>
          </div>
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1.6fr 1fr', alignItems: 'start', marginBottom: 20 }}>
        <Card>
          <CardHead icon="trend" title="XP დროში" action={<span className="pill" style={{ background: 'var(--bg-3)' }}>ბოლო 14 დღე</span>} />
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 200 }} preserveAspectRatio="none">
            <defs>
              <linearGradient id="xpArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,140,66,0.35)" />
                <stop offset="100%" stopColor="rgba(255,140,66,0)" />
              </linearGradient>
              <linearGradient id="xpLine" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#ff8c42" /><stop offset="100%" stopColor="#f25c54" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#xpArea)" />
            <path d={linePath} fill="none" stroke="url(#xpLine)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={3.5} fill="#1a1410" stroke="#ff8c42" strokeWidth={2} />)}
          </svg>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
            {hist.filter((_, i) => i % 2 === 0).map((h, i) => <span key={i} className="muted tiny">{h.d}</span>)}
          </div>
        </Card>

        <Card style={{ textAlign: 'center' }}>
          <CardHead icon="check" title="დასრულების მაჩვენებელი" />
          <div style={{ display: 'grid', placeItems: 'center', padding: '8px 0' }}>
            <Ring pct={data.completion.pct} size={150} stroke={14}>
              <div><div style={{ fontSize: 34, fontWeight: 700 }}>{data.completion.pct}%</div><div className="muted tiny">ამოცანები</div></div>
            </Ring>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 8 }}>
            <div><div style={{ fontWeight: 700, color: 'var(--success)' }}>{data.completion.completed}</div><div className="muted tiny">დასრულდა</div></div>
            <div><div style={{ fontWeight: 700, color: 'var(--danger)' }}>{data.completion.skipped}</div><div className="muted tiny">გამოტოვდა</div></div>
          </div>
        </Card>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', alignItems: 'start' }}>
        <Card>
          <CardHead icon="flame" title="სტრიკის ისტორია" action={<span className="muted tiny">ბოლო 5 კვირა</span>} />
          <div style={{ display: 'flex', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 1fr)', gap: 6, fontSize: 10, color: 'var(--text-dim)', paddingTop: 2 }}>
              {['ორ', '', 'ოთ', '', 'პა', '', 'კვ'].map((d, i) => <span key={i} style={{ height: 22, lineHeight: '22px' }}>{d}</span>)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, flex: 1 }}>
              {Array.from({ length: 5 }).map((_, col) => (
                <div key={col} style={{ display: 'grid', gridTemplateRows: 'repeat(7, 1fr)', gap: 6 }}>
                  {Array.from({ length: 7 }).map((_, row) => {
                    const v = heat[col * 7 + row] ?? 0;
                    return <div key={row} title={v + ' აქტივობა'} style={{ height: 22, borderRadius: 6, background: heatColor(v) }} />;
                  })}
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 14 }}>
            <span className="muted tiny">ნაკლები</span>
            {[0, 1, 2, 3].map((v) => <span key={v} style={{ width: 14, height: 14, borderRadius: 4, background: heatColor(v) }} />)}
            <span className="muted tiny">მეტი</span>
          </div>
        </Card>

        <Card>
          <CardHead icon="layers" title="კურსებისა და მიზნების დონეები" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {data.tracks.length === 0 && <div className="muted tiny">ჯერ მონაცემი არ არის.</div>}
            {data.tracks.map((t: any, i: number) => (
              <div key={i}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 7 }}>
                  <div style={{ width: 30, height: 30, borderRadius: 9, background: `color-mix(in srgb, ${t.color} 18%, transparent)`, color: t.color, display: 'grid', placeItems: 'center' }}>
                    <Icon name={t.icon} style={{ width: 16, height: 16 }} />
                  </div>
                  <span style={{ fontWeight: 600, fontSize: 14, flex: 1 }}>{t.name}</span>
                  <span className="pill" style={{ background: `color-mix(in srgb, ${t.color} 16%, transparent)`, color: t.color }}>დონე {t.level}</span>
                </div>
                <div className="goal-prog" style={{ margin: 0 }}><div className="f" style={{ width: t.pct + '%', background: t.color }} /></div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
