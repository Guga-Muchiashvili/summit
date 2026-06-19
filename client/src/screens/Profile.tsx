import { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { useFetch } from '../hooks';
import { api } from '../api';
import { Icon, Card, CardHead, RankGlyph, Loading } from '../components';
import { RewardForm } from './RewardForm';
import type { Prefs, Reward } from '../types';

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{
      width: 46, height: 27, borderRadius: 20, border: 'none', cursor: 'pointer', position: 'relative',
      background: on ? 'var(--accent-grad)' : 'var(--bg-4)', transition: 'background .2s', flex: '0 0 auto',
    }}>
      <span style={{ position: 'absolute', top: 3, left: on ? 22 : 3, width: 21, height: 21, borderRadius: '50%', background: '#fff', transition: 'left .2s', boxShadow: '0 1px 3px rgba(0,0,0,.3)' }} />
    </button>
  );
}

function Pref({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 14.5 }}>{label}</div>
        {sub && <div className="muted tiny" style={{ marginTop: 2 }}>{sub}</div>}
      </div>
      {children}
    </div>
  );
}

export function Profile() {
  const { profile, state, rankInfo, streak, refresh, pushToast } = useApp();
  const cal = useFetch(() => api.calendarStatus(), []);
  const rk = useFetch(() => api.ranks(), []);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [showReward, setShowReward] = useState(false);
  const [editReward, setEditReward] = useState<Reward | null>(null);

  useEffect(() => { if (profile) { setPrefs(profile.prefs); setName(profile.name); setTitle(profile.title); } }, [profile]);

  if (!profile || !state || !rankInfo || !prefs) return <Loading />;

  async function savePref(patch: Partial<Prefs>) {
    const nextPrefs = { ...prefs!, ...patch };
    setPrefs(nextPrefs);
    await api.prefs(patch as Record<string, unknown>);
    refresh();
  }
  async function saveProfile() {
    await api.profile({ name, title });
    setEditing(false);
    refresh();
  }
  async function connectGoogle() {
    if (!cal.data?.googleAvailable) { pushToast('Google ჯერ არ არის კონფიგურირებული — იხ. README'); return; }
    window.location.href = (((import.meta as any).env?.VITE_API_BASE ?? '') as string) + '/api/calendar/auth';
  }
  async function disconnectGoogle() { await api.calendarDisconnect(); cal.reload(); }
  async function delReward(r: Reward) { await api.deleteReward(r.id); rk.reload(); }

  const connected = cal.data?.mode === 'google';

  return (
    <div className="screen-enter">
      <div className="page-head"><h1>პროფილი და პარამეტრები</h1><p>მართე შენი ანგარიში, კალენდარი და ჯილდოები</p></div>

      <Card style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
        <div className="avatar" style={{ width: 72, height: 72, fontSize: 26, borderRadius: 22 }}>{profile.initials}</div>
        <div style={{ flex: 1, minWidth: 240 }}>
          {editing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 360 }}>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="სახელი" />
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="აღწერა" />
            </div>
          ) : (
            <>
              <div style={{ fontSize: 22, fontWeight: 700 }}>{profile.name}</div>
              <div className="muted">{profile.title} · {profile.joined}</div>
              <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
                <span className="pill" style={{ background: 'rgba(247,200,74,0.14)', color: 'var(--gold)' }}><RankGlyph rank={rankInfo.cur} size={14} />{rankInfo.cur.name}</span>
                <span className="pill xp-tag">{state.xp.toLocaleString('ka-GE')} XP</span>
                <span className="pill" style={{ background: 'rgba(255,122,60,0.14)', color: 'var(--flame)' }}><Icon name="flame" style={{ width: 13, height: 13 }} />{streak} დღე</span>
              </div>
            </>
          )}
        </div>
        {editing
          ? <div style={{ display: 'flex', gap: 8 }}><button className="btn btn-ghost" onClick={() => setEditing(false)}>გაუქმება</button><button className="btn btn-primary" onClick={saveProfile}>შენახვა</button></div>
          : <button className="btn btn-ghost" onClick={() => setEditing(true)}>პროფილის რედაქტირება</button>}
      </Card>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', alignItems: 'start' }}>
        <div className="grid" style={{ gridTemplateColumns: '1fr' }}>
          <Card>
            <CardHead icon="calendar" title="Google Calendar" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '6px 0' }}>
              <div style={{ width: 50, height: 50, borderRadius: 14, background: 'var(--bg-3)', display: 'grid', placeItems: 'center', flex: '0 0 auto' }}>
                <Icon name="google" style={{ width: 26, height: 26 }} />
              </div>
              <div style={{ flex: 1 }}>
                {connected
                  ? <><div style={{ fontWeight: 600 }}>დაკავშირებულია</div><div className="muted tiny">{cal.data?.email} · მოვლენები იკითხება</div></>
                  : <><div style={{ fontWeight: 600 }}>Demo რეჟიმი</div><div className="muted tiny">{cal.data?.googleAvailable ? 'დააკავშირე რეალური Google Calendar' : 'ნიმუშ მოვლენებს აჩვენებს · რეალურისთვის იხ. README'}</div></>}
              </div>
              {connected
                ? <span className="pill" style={{ background: 'rgba(78,199,127,0.15)', color: 'var(--success)' }}>● აქტიური</span>
                : <span className="pill" style={{ background: 'var(--bg-3)' }}>demo</span>}
            </div>
            <div className="hr" />
            {connected
              ? <button className="btn btn-ghost btn-block" onClick={disconnectGoogle}>გათიშვა</button>
              : <button className="btn btn-primary btn-block" onClick={connectGoogle}><Icon name="google" />Google Calendar-თან დაკავშირება</button>}
          </Card>

          <Card>
            <CardHead icon="settings" title="დაგეგმვის პარამეტრები" />
            <Pref label="დღის დაწყება" sub="როდის დაიწყოს გეგმის ბლოკები">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button className="btn btn-ghost" style={{ padding: 6, width: 32 }} onClick={() => savePref({ dayStartHour: Math.max(4, prefs.dayStartHour - 1) })}>−</button>
                <b style={{ width: 46, textAlign: 'center' }}>{String(prefs.dayStartHour).padStart(2, '0')}:00</b>
                <button className="btn btn-ghost" style={{ padding: 6, width: 32 }} onClick={() => savePref({ dayStartHour: Math.min(11, prefs.dayStartHour + 1) })}>+</button>
              </div>
            </Pref>
            <Pref label="ფოკუს-ბლოკები დღეში" sub="რამდენი ღრმა-სამუშაო სესია">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button className="btn btn-ghost" style={{ padding: 6, width: 32 }} onClick={() => savePref({ focusBlocks: Math.max(1, prefs.focusBlocks - 1) })}>−</button>
                <b style={{ width: 18, textAlign: 'center' }}>{prefs.focusBlocks}</b>
                <button className="btn btn-ghost" style={{ padding: 6, width: 32 }} onClick={() => savePref({ focusBlocks: Math.min(8, prefs.focusBlocks + 1) })}>+</button>
              </div>
            </Pref>
            <Pref label="ავტომატური გადანაწილება" sub="გამოტოვებული ამოცანები გადანაწილდეს კვირაში">
              <Toggle on={prefs.autoPush} onClick={() => savePref({ autoPush: !prefs.autoPush })} />
            </Pref>
            <Pref label="XP-ის ჯარიმები" sub="გამოტოვებულ ამოცანაზე XP-ის დაკარგვა">
              <Toggle on={prefs.penalties} onClick={() => savePref({ penalties: !prefs.penalties })} />
            </Pref>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14.5 }}>მკაცრი რეჟიმი 🔥</div>
                <div className="muted tiny" style={{ marginTop: 2 }}>გაორმაგებული XP და ჯარიმები</div>
              </div>
              <Toggle on={prefs.hardMode} onClick={() => savePref({ hardMode: !prefs.hardMode })} />
            </div>
          </Card>
        </div>

        <Card>
          <CardHead icon="trophy" title="ჩემი ჯილდოები" action={<button className="btn btn-primary" style={{ padding: '7px 13px', fontSize: 13 }} onClick={() => { setEditReward(null); setShowReward(true); }}><Icon name="plus" />ახალი</button>} />
          <p className="muted tiny" style={{ marginBottom: 14 }}>განსაზღვრე ნამდვილი ჯილდოები, რომლებსაც რანგის აწევისას გახსნი.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(rk.data?.rewards ?? []).map((rw) => (
              <div className="read-item" key={rw.id} style={{ padding: 12 }}>
                <div className="reward-emoji" style={{ width: 40, height: 40, fontSize: 20, borderRadius: 11 }}>{rw.emoji}</div>
                <div style={{ flex: 1 }}>
                  <div className="ri-title" style={{ fontSize: 14 }}>{rw.title}</div>
                  <div className="ri-sub">{(rk.data?.ranks.find((r) => r.id === rw.tier)?.name) ?? rw.tier} რანგზე</div>
                </div>
                {rw.unlocked
                  ? <span className="pill" style={{ background: 'rgba(78,199,127,0.15)', color: 'var(--success)' }}>გახსნილია</span>
                  : <span className="pill"><Icon name="lock" style={{ width: 12, height: 12 }} /></span>}
                <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => { setEditReward(rw); setShowReward(true); }}><Icon name="edit" style={{ width: 15, height: 15 }} /></button>
                <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => delReward(rw)}><Icon name="trash" style={{ width: 15, height: 15 }} /></button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {showReward && <RewardForm reward={editReward ?? undefined} onClose={() => setShowReward(false)} onSaved={() => { setShowReward(false); rk.reload(); }} />}
    </div>
  );
}
