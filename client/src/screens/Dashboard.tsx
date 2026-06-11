import { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { useFetch } from '../hooks';
import { api } from '../api';
import {
  Icon, Ring, Card, CardHead, XPTag, Check, Loading, catColor, catName,
} from '../components';
import type { Task } from '../types';

export function Dashboard() {
  const { go, applyResult, rankInfo, streak } = useApp();
  const { data, loading } = useFetch(() => api.dashboard(), []);
  const [plan, setPlan] = useState<Task[]>([]);

  useEffect(() => { if (data) setPlan(data.todayPlan); }, [data]);

  if (loading || !data || !rankInfo) return <Loading />;

  const doneCount = plan.filter((t) => t.done).length;
  const dayPct = plan.length ? Math.round((doneCount / plan.length) * 100) : 0;
  const earned = plan.filter((t) => t.done).reduce((s, t) => s + t.xp, 0);
  const remaining = plan.filter((t) => !t.done).reduce((s, t) => s + t.xp, 0);

  async function toggle(t: Task) {
    const resp = await api.completeTask(t.id);
    setPlan((p) => p.map((x) => (x.id === t.id ? { ...x, done: resp.done } : x)));
    applyResult(resp, resp.done ? 'ამოცანა შესრულდა!' : 'ამოცანა გაუქმდა');
  }

  const tiles = [
    { l: 'დღევანდელი XP', v: '+' + earned, ic: 'zap', c: 'var(--xp)', bg: 'rgba(255,180,84,0.14)', d: `კიდევ ${remaining} XP დღეს` },
    { l: 'სტრიკი', v: streak + ' დღე', ic: 'flame', c: 'var(--flame)', bg: 'rgba(255,122,60,0.14)', d: `რეკორდი ${data.state.bestStreak} დღე` },
    { l: 'დასრულებული', v: doneCount + '/' + plan.length, ic: 'check', c: 'var(--success)', bg: 'rgba(78,199,127,0.14)', d: dayPct + '% დღის გეგმა' },
    { l: 'რანგამდე', v: rankInfo.next ? rankInfo.toNext.toLocaleString('ka-GE') : '🏆', ic: 'trophy', c: 'var(--gold)', bg: 'rgba(247,200,74,0.14)', d: rankInfo.next ? rankInfo.next.name + ' რანგი' : 'მაქს. რანგი' },
  ];

  return (
    <div className="screen-enter">
      <div className="page-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1>გამარჯობა, {data.profile.name.split(' ')[0]} 👋</h1>
          <p>{data.date.dow}, {data.date.day} {data.date.month} · დღეს {plan.length - doneCount} ამოცანა გელოდება</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={() => go('calendar')}><Icon name="calendar" />კალენდარი</button>
          <button className="btn btn-primary" onClick={() => go('challenge')}><Icon name="bolt" />დღის გამოწვევა</button>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
        {tiles.map((t, i) => (
          <div className="stat-tile pop-in" key={i} style={{ animationDelay: i * 0.05 + 's' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div className="ic" style={{ background: t.bg, color: t.c }}><Icon name={t.ic} style={{ width: 20, height: 20 }} /></div>
            </div>
            <div className="v">{t.v}</div>
            <div className="l">{t.l}</div>
            <div className="delta up">{t.d}</div>
          </div>
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1.55fr 1fr', alignItems: 'start' }}>
        <Card>
          <div className="card-h">
            <Icon name="calendar" className="ic" />
            <h3>დღის გეგმა</h3>
            <div className="more" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button className="btn btn-soft" style={{ padding: '6px 12px' }} onClick={() => { localStorage.setItem('summit_goals_tab', 'd'); go('goals'); }}><Icon name="plus" />თასქი</button>
              <Ring pct={dayPct} size={44} stroke={6}><div style={{ fontSize: 12, fontWeight: 700 }}>{dayPct}%</div></Ring>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {plan.map((t) => (
              <div className={'task' + (t.done ? ' done' : '')} key={t.id}>
                <span className="time">{t.time}</span>
                <span className="cat-bar" style={{ background: catColor(t.cat) }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="task-title">{t.title}</div>
                  <div className="task-sub">{t.sub} · {catName(t.cat)}</div>
                </div>
                <XPTag value={t.xp} />
                <Check done={t.done} onClick={() => toggle(t)} />
              </div>
            ))}
          </div>
          <div className="hr" />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="muted tiny">დასრულდა {doneCount}/{plan.length} · მოპოვებული {earned} XP</span>
            <button className="btn btn-soft" onClick={() => go('calendar')}>სრული კვირა <Icon name="arrowRight" /></button>
          </div>
        </Card>

        <div className="grid" style={{ gridTemplateColumns: '1fr' }}>
          <Card style={{ background: 'linear-gradient(135deg, #2a1d18, var(--bg-2))', cursor: 'pointer' }} onClick={() => go('challenge')}>
            <div className="card-h">
              <div className="ic" style={{ width: 32, height: 32, borderRadius: 9, background: 'var(--accent-soft)', display: 'grid', placeItems: 'center', color: 'var(--accent)' }}>
                <Icon name="bolt" style={{ width: 18, height: 18 }} />
              </div>
              <h3>დღის გამოწვევა</h3>
              <span className="more pill" style={{ background: 'rgba(255,140,66,0.15)', color: 'var(--accent-2)' }}>4 წთ</span>
            </div>
            <div className="pill" style={{ background: 'rgba(183,148,246,0.14)', color: 'var(--cat-lesson)', marginBottom: 10 }}>{data.learning.monthly.domain}</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>{data.learning.daily.topic}</div>
            <p className="muted tiny" style={{ lineHeight: 1.55 }}>წაიკითხე მოკლე მასალა და გაიარე ვიქტორინა.</p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
              <XPTag value={35} />
              <button className="btn btn-primary">დაწყება <Icon name="arrowRight" /></button>
            </div>
          </Card>

          <Card>
            <CardHead icon="target" title="მიზნების პროგრესი" action={<button className="btn btn-soft" style={{ padding: '6px 12px' }} onClick={() => go('goals')}>ყველა</button>} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {data.goalsPreview.length === 0 && <div className="muted tiny">ჯერ მიზანი არ გაქვს — დაამატე „მიზნებში“.</div>}
              {data.goalsPreview.map((g: any) => (
                <div key={g.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>{g.title}</span>
                    <span style={{ fontWeight: 700, fontSize: 13.5, color: catColor(g.cat) }}>{g.pct}%</span>
                  </div>
                  <div className="goal-prog" style={{ margin: 0 }}><div className="f" style={{ width: g.pct + '%', background: catColor(g.cat) }} /></div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHead icon="trophy" title="ბოლო ჯილდოები" action={<button className="btn btn-soft" style={{ padding: '6px 12px' }} onClick={() => go('ranks')}>ყველა</button>} />
            <div style={{ display: 'flex', gap: 12 }}>
              {data.rewardsPreview.length === 0 && <div className="muted tiny">ჯილდოები რანგის აწევისას გაიხსნება.</div>}
              {data.rewardsPreview.map((r: any) => (
                <div key={r.id} style={{ flex: 1, textAlign: 'center', background: 'var(--bg-1)', border: '1px solid var(--border)', borderRadius: 14, padding: '14px 8px' }}>
                  <div style={{ fontSize: 30 }}>{r.emoji}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginTop: 6 }}>{r.title}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
