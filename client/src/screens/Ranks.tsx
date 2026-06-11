import { useState } from 'react';
import { useApp } from '../AppContext';
import { useFetch } from '../hooks';
import { api } from '../api';
import { Icon, Card, CardHead, RankGlyph, Loading } from '../components';
import { RewardForm } from './RewardForm';
import type { Reward } from '../types';

export function Ranks() {
  const { pushToast } = useApp();
  const { data, loading, reload } = useFetch(() => api.ranks(), []);
  const [showForm, setShowForm] = useState(false);

  if (loading || !data) return <Loading />;
  const { rankInfo, ranks, rewards, xp } = data;
  const linePct = ((rankInfo.idx + rankInfo.pct / 100) / (ranks.length - 1)) * 100;
  const rankName = (id: string) => ranks.find((r) => r.id === id)?.name ?? id;
  const rankMin = (id: string) => ranks.find((r) => r.id === id)?.min ?? 0;

  async function claim(r: Reward) {
    await api.claimReward(r.id);
    pushToast('ჯილდო გამოყენებულია — დაიმსახურე! 🎉');
    reload();
  }

  return (
    <div className="screen-enter">
      <div className="page-head">
        <h1>რანგი და ჯილდოები</h1>
        <p>დააგროვე XP, აიწიე რანგში და გახსენი შენ მიერ განსაზღვრული ნამდვილი ჯილდოები</p>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '360px 1fr', alignItems: 'start' }}>
        <Card>
          <CardHead icon="trophy" title="რანგების კიბე" />
          <div className="ladder" style={{ position: 'relative' }}>
            <div className="rank-line"><div className="f" style={{ height: linePct + '%' }} /></div>
            {[...ranks].reverse().map((r) => {
              const origIdx = ranks.findIndex((x) => x.id === r.id);
              const reached = origIdx < rankInfo.idx;
              const current = origIdx === rankInfo.idx;
              return (
                <div className="rank-row" key={r.id}>
                  <div className={'rank-node' + (reached ? ' reached' : '') + (current ? ' current' : '')}>
                    {(reached || current) ? <RankGlyph rank={r} size={34} /> : <Icon name="lock" style={{ width: 22, height: 22, color: 'var(--text-dim)' }} />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 16, color: current ? 'var(--accent)' : reached ? 'var(--text-hi)' : 'var(--text-lo)' }}>{r.name}</div>
                    <div className="muted tiny">{r.min.toLocaleString('ka-GE')} XP</div>
                  </div>
                  {current && <span className="pill" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>შენ აქ ხარ</span>}
                  {reached && <span className="pill" style={{ background: 'rgba(78,199,127,0.15)', color: 'var(--success)' }}>✓</span>}
                </div>
              );
            })}
          </div>
          <div className="hr" />
          <div style={{ textAlign: 'center' }}>
            <div className="muted tiny">{rankInfo.next ? rankInfo.next.name + ' რანგამდე' : 'მაქსიმალური რანგი'}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--xp)', margin: '4px 0' }}>{rankInfo.next ? rankInfo.toNext.toLocaleString('ka-GE') + ' XP' : '🏆'}</div>
            <div className="goal-prog" style={{ margin: '8px 0 0' }}><div className="f" style={{ width: rankInfo.pct + '%', background: 'var(--accent-grad)' }} /></div>
          </div>
        </Card>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3 style={{ fontSize: 17, fontWeight: 700 }}>ჯილდოები</h3>
            <button className="btn btn-soft" style={{ padding: '7px 13px' }} onClick={() => setShowForm(true)}><Icon name="plus" />ჯილდოს დამატება</button>
          </div>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {rewards.map((rw) => (
              <div className={'reward-card ' + (rw.unlocked ? 'unlocked' : 'locked')} key={rw.id}>
                {!rw.unlocked && <span className="lock-overlay"><Icon name="lock" /></span>}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
                  <div className="reward-emoji">{rw.emoji}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15.5 }}>{rw.title}</div>
                    <div className="muted tiny">{rw.sub}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="pill" style={{ background: rw.unlocked ? 'rgba(78,199,127,0.15)' : 'var(--bg-3)', color: rw.unlocked ? 'var(--success)' : 'var(--text-lo)' }}>
                    {rw.claimedAt ? '✓ გამოყენებული' : rw.unlocked ? '✓ გახსნილია' : rankName(rw.tier) + ' რანგზე'}
                  </span>
                  {rw.unlocked
                    ? <button className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 13 }} disabled={!!rw.claimedAt} onClick={() => claim(rw)}>{rw.claimedAt ? 'მზადაა' : 'გამოყენება'}</button>
                    : <span className="muted tiny" style={{ fontWeight: 600 }}>{Math.max(0, rankMin(rw.tier) - xp).toLocaleString('ka-GE')} XP</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showForm && <RewardForm onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); reload(); }} />}
    </div>
  );
}
