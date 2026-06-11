import { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { useFetch } from '../hooks';
import { api } from '../api';
import { Icon, Ring, Card, CardHead, Check, Loading } from '../components';
import type { LearningTrack, ReadingItem } from '../types';

export function Learning() {
  const { go, applyResult } = useApp();
  const { data, loading, reload } = useFetch(() => api.learning(), []);
  const [track, setTrack] = useState<LearningTrack | null>(null);
  const [showCourses, setShowCourses] = useState(false);

  useEffect(() => { if (data) setTrack(data.track); }, [data]);
  if (loading || !data || !track) return <Loading />;

  const doneCount = track.reading.filter((r) => r.done).length;

  async function toggleRead(r: ReadingItem) {
    const resp = await api.learningRead(r.id);
    setTrack((t) => t ? { ...t, reading: t.reading.map((x) => (x.id === r.id ? { ...x, done: !x.done } : x)) } : t);
    applyResult(resp, !r.done ? 'მასალა წაკითხულია' : null);
  }

  return (
    <div className="screen-enter">
      <div className="hero-banner" style={{ marginBottom: 22, display: 'flex', alignItems: 'center', gap: 28, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', zIndex: 1, flex: 1, minWidth: 280 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
            <span className="pill" style={{ background: 'rgba(183,148,246,0.16)', color: 'var(--cat-lesson)' }}><Icon name="columns" style={{ width: 13, height: 13 }} />ამ თვის დიდი თემა</span>
            <button className="btn btn-soft" style={{ padding: '6px 12px', position: 'relative', zIndex: 1 }} onClick={() => setShowCourses(true)}><Icon name="refresh" />კურსის შეცვლა</button>
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.02em', margin: '4px 0 8px' }}>{track.name}</h1>
          <p style={{ color: 'var(--text-mid)', fontSize: 15, maxWidth: 460 }}>{track.desc}</p>
          <div style={{ display: 'flex', gap: 18, marginTop: 18 }}>
            <div><div style={{ fontSize: 22, fontWeight: 700 }}>{track.level}</div><div className="muted tiny">დონე · {track.levelName}</div></div>
            <div><div style={{ fontSize: 22, fontWeight: 700 }}>{doneCount}/{track.reading.length}</div><div className="muted tiny">მასალა</div></div>
            <div><div style={{ fontSize: 22, fontWeight: 700, color: 'var(--xp)' }}>{track.xpInLevel}/{track.xpForLevel}</div><div className="muted tiny">XP დონეზე</div></div>
          </div>
        </div>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <Ring pct={track.pct} size={138} stroke={13}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 30, fontWeight: 700 }}>{track.pct}%</div>
              <div className="muted tiny">დონემდე</div>
            </div>
          </Ring>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1.4fr 1fr', alignItems: 'start' }}>
        <div className="grid" style={{ gridTemplateColumns: '1fr' }}>
          {/* curriculum / სასწავლო პროგრამა */}
          <Card>
            <CardHead icon="layers" title="სასწავლო პროგრამა" action={<span className="muted tiny">დალაგებული ეტაპები</span>} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {track.curriculum.map((m, i) => (
                <div className="read-item" key={i}>
                  <div style={{ width: 30, height: 30, borderRadius: 9, background: i === 0 ? 'var(--accent-grad)' : 'var(--bg-3)', color: i === 0 ? '#fff' : 'var(--text-mid)', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 13, flex: '0 0 auto' }}>{i + 1}</div>
                  <div style={{ flex: 1 }}>
                    <div className="ri-title" style={{ fontSize: 14.5 }}>{m.title}</div>
                    <div className="ri-sub">{m.focus}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* reading list */}
          <Card>
            <CardHead icon="book" title="რიდინგ-ლისტი" action={<span className="muted tiny" style={{ fontWeight: 600 }}>{doneCount}/{track.reading.length} დასრულდა</span>} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {track.reading.map((r) => (
                <div className={'read-item' + (r.done ? ' done' : '')} key={r.id}>
                  <Check done={r.done} onClick={() => toggleRead(r)} />
                  <div style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--bg-3)', display: 'grid', placeItems: 'center', color: 'var(--text-mid)', flex: '0 0 auto' }}>
                    <Icon name={r.type === 'video' ? 'play' : 'book'} style={{ width: 16, height: 16 }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="ri-title">{r.title}</div>
                    <div className="ri-sub">{r.sub}</div>
                  </div>
                  <span className="pill ri-type">+10 XP</span>
                </div>
              ))}
            </div>
            <div className="hr" />
            <button className="btn btn-primary btn-block btn-lg" onClick={() => go('quiz')}>
              <Icon name="bolt" />ვიქტორინის დაწყება — დონის ასაწევად
            </button>
          </Card>

          {/* სრული კურსის რესურსები */}
          <Card>
            <CardHead icon="layers" title="სრული კურსი — რესურსები" action={<span className="muted tiny">თვის გასავლელად</span>} />
            <ResourceGroup icon="book" color="var(--cat-reading)" label="წიგნები" items={track.resources?.books ?? []} />
            <ResourceGroup icon="play" color="var(--accent-2)" label="ვიდეოები / YouTube" items={track.resources?.videos ?? []} />
            <ResourceGroup icon="columns" color="var(--cat-lesson)" label="ონლაინ კურსები" items={track.resources?.courses ?? []} />
          </Card>
        </div>

        <div className="grid" style={{ gridTemplateColumns: '1fr' }}>
          {/* ამ კვირის / დღის ფოკუსი */}
          <Card>
            <CardHead icon="target" title="ფოკუსი ახლა" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <FocusRow icon="columns" color="var(--cat-lesson)" bg="rgba(183,148,246,0.15)" title={data.weekly.topic} sub="ამ კვირის ცალკე თემა" />
              <FocusRow icon="bolt" color="var(--accent-2)" bg="rgba(255,140,66,0.15)" title={data.daily.topic} sub="დღის კონკრეტული ქვე-თემა" />
              <FocusRow icon="trophy" color="var(--gold)" bg="rgba(247,200,74,0.15)" title={data.monthly.challenge} sub="თვის დიდი გამოწვევა" />
            </div>
          </Card>

          {/* action plan */}
          <Card>
            <CardHead icon="trend" title="სამოქმედო გეგმა" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {track.actionPlan.map((step, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: i === track.actionPlan.length - 1 ? 'var(--accent)' : 'var(--text-dim)', marginTop: 6, flex: '0 0 auto' }} />
                  <span style={{ fontSize: 13.5, color: 'var(--text-mid)', lineHeight: 1.5 }}>{step}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* დონის გზა */}
          <Card>
            <CardHead icon="layers" title="დონის გზა" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1, 2, 3, 4, 5].map((n) => {
                const names = ['დამწყები', 'მოყვარული', 'მცოდნე', 'ექსპერტი', 'ოსტატი'];
                const done = n < track.level, cur = n === track.level;
                return (
                  <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 12, opacity: done || cur ? 1 : 0.5 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 8, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 12,
                      background: cur ? 'var(--accent-grad)' : done ? 'rgba(78,199,127,0.18)' : 'var(--bg-3)',
                      color: cur ? '#fff' : done ? 'var(--success)' : 'var(--text-lo)' }}>{done ? '✓' : n}</div>
                    <span style={{ fontWeight: cur ? 700 : 500, fontSize: 13.5 }}>დონე {n} · {names[n - 1]}</span>
                    {cur && <span className="pill" style={{ marginLeft: 'auto', background: 'var(--accent-soft)', color: 'var(--accent)' }}>მიმდინარე</span>}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
      {showCourses && <CoursePicker current={track.name} onClose={() => setShowCourses(false)} onPicked={() => { setShowCourses(false); reload(); }} />}
    </div>
  );
}

function CoursePicker({ current, onClose, onPicked }: { current: string; onClose: () => void; onPicked: () => void }) {
  const { data, loading } = useFetch(() => api.learningDomains(), []);
  const [busy, setBusy] = useState('');
  async function pick(id: string) {
    setBusy(id);
    try { await api.setCourse(id); onPicked(); } finally { setBusy(''); }
  }
  return (
    <div className="modal-scrim left" onClick={onClose}>
      <div className="modal form-modal" style={{ maxWidth: 620, maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn modal-close" onClick={onClose}><Icon name="x" /></button>
        <h2>აირჩიე სასწავლო კურსი</h2>
        <p className="modal-sub">{loading ? 'იტვირთება…' : (data?.domains.length ?? 0) + ' კურსი ხელმისაწვდომია. აირჩიე ნებისმიერი თემა.'}</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {(data?.domains ?? []).map((d) => (
            <button key={d.id} className="read-item" style={{ textAlign: 'left', cursor: 'pointer', border: d.name === current ? '1.5px solid var(--accent)' : undefined }} onClick={() => pick(d.id)} disabled={!!busy}>
              <div style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--accent-soft)', display: 'grid', placeItems: 'center', color: 'var(--accent)', flex: '0 0 auto' }}>
                <Icon name={busy === d.id ? 'refresh' : 'book'} style={{ width: 16, height: 16 }} />
              </div>
              <div style={{ flex: 1 }}>
                <div className="ri-title" style={{ fontSize: 14 }}>{d.name}{d.name === current ? ' ✓' : ''}</div>
                <div className="ri-sub" style={{ whiteSpace: 'normal' }}>{d.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ResourceGroup({ icon, color, label, items }: { icon: string; color: string; label: string; items: { title: string; by?: string; url?: string }[] }) {
  if (!items.length) return null;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0 8px' }}>
        <Icon name={icon} style={{ width: 15, height: 15, color }} />
        <span style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text-mid)' }}>{label}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map((it, i) => {
          const inner = (
            <>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: `color-mix(in srgb, ${color} 16%, transparent)`, color, display: 'grid', placeItems: 'center', flex: '0 0 auto' }}>
                <Icon name={icon} style={{ width: 14, height: 14 }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="ri-title" style={{ fontSize: 13.5 }}>{it.title}</div>
                {it.by && <div className="ri-sub">{it.by}</div>}
              </div>
              {it.url && <Icon name="arrowRight" style={{ width: 15, height: 15, color: 'var(--text-lo)' }} />}
            </>
          );
          return it.url ? (
            <a key={i} className="read-item" href={it.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>{inner}</a>
          ) : (
            <div key={i} className="read-item">{inner}</div>
          );
        })}
      </div>
    </div>
  );
}

function FocusRow({ icon, color, bg, title, sub }: { icon: string; color: string; bg: string; title: string; sub: string }) {
  return (
    <div className="read-item">
      <div style={{ width: 34, height: 34, borderRadius: 9, background: bg, display: 'grid', placeItems: 'center', color, flex: '0 0 auto' }}>
        <Icon name={icon} style={{ width: 16, height: 16 }} />
      </div>
      <div style={{ flex: 1 }}>
        <div className="ri-title" style={{ fontSize: 14 }}>{title}</div>
        <div className="ri-sub">{sub}</div>
      </div>
    </div>
  );
}
