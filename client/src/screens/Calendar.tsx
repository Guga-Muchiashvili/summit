import { useState } from 'react';
import { useApp } from '../AppContext';
import { useFetch } from '../hooks';
import { api } from '../api';
import { Icon, Card, CardHead, Loading, CATS, catColor } from '../components';
import type { CalEvent, Category } from '../types';

const CAL_START = 6, CAL_END = 22, HOUR_H = 56;
const DOW_SHORT = ['ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვ'];

function fmt(h: number) {
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

function weekDays() {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return { dow: DOW_SHORT[i], num: d.getDate(), today: d.toDateString() === now.toDateString() };
  });
}

export function Calendar() {
  const { pushToast } = useApp();
  const ev = useFetch(() => api.calendarEvents(), []);
  const st = useFetch(() => api.calendarStatus(), []);
  const adv = useFetch(() => api.advice(), []);
  const [showAdd, setShowAdd] = useState(false);

  if (ev.loading || st.loading) return <Loading />;
  const events: CalEvent[] = ev.data?.events ?? [];
  const days = weekDays();
  const todayCol = days.findIndex((d) => d.today);

  const hours: number[] = [];
  for (let h = CAL_START; h <= CAL_END; h++) hours.push(h);

  const connected = st.data?.mode === 'google';

  async function connect() {
    if (!st.data?.googleAvailable) {
      pushToast('Google ჯერ არ არის კონფიგურირებული — იხ. README');
      return;
    }
    window.location.href = (((import.meta as any).env?.VITE_API_BASE ?? '') as string) + '/api/calendar/auth';
  }

  async function delEvent(id: string) {
    await api.deleteEvent(id);
    pushToast('კალენდრიდან წაიშალა');
    ev.reload();
  }

  return (
    <div className="screen-enter">
      <div className="cal-toolbar">
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>{days[0].num}–{days[6].num} · ამ კვირის გეგმა</h1>
        </div>
        {connected ? (
          <span className="pill" style={{ background: 'rgba(78,199,127,0.13)', color: 'var(--success)', padding: '7px 12px' }}>
            <span style={{ display: 'inline-flex', width: 14, height: 14 }}><Icon name="google" style={{ width: 14, height: 14 }} /></span>
            {st.data?.email ?? 'Google'} სინქრონიზებულია
          </span>
        ) : (
          <button className="btn btn-ghost" onClick={connect}>
            <Icon name="google" />{st.data?.googleAvailable ? 'Google-თან დაკავშირება' : 'Demo რეჟიმი'}
          </button>
        )}
        <button className="btn btn-ghost"><Icon name="chevron" style={{ transform: 'rotate(180deg)' }} /></button>
        <button className="btn btn-ghost">დღეს</button>
        <button className="btn btn-ghost"><Icon name="chevron" /></button>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}><Icon name="plus" />ბლოკი</button>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 320px', alignItems: 'start' }}>
        <div className="cal-grid">
          <div className="cal-head">
            <div className="corner" />
            {days.map((d, i) => (
              <div key={i} className={'cal-daycol' + (i === todayCol ? ' today' : '')}>
                <div className="dow">{d.dow}</div>
                <div className="dnum">{d.num}</div>
              </div>
            ))}
          </div>
          <div className="cal-body">
            <div className="cal-hours">
              {hours.map((h) => <div key={h} className="cal-hour-label">{fmt(h)}</div>)}
            </div>
            {days.map((_, col) => (
              <div key={col} className={'cal-col' + (col === todayCol ? ' today' : '')}>
                {hours.map((h) => <div key={h} className="cal-hour-line" />)}
                {events.filter((e) => e.day === col).map((e) => {
                  const top = (e.start - CAL_START) * HOUR_H;
                  const height = e.dur * HOUR_H - 4;
                  const color = catColor(e.cat);
                  const isApp = e.source !== 'google';
                  return (
                    <div key={e.id} className={'cal-event' + (e.done ? ' done' : '')}
                      title={isApp ? 'დააჭირე წასაშლელად' : undefined}
                      onClick={isApp ? () => delEvent(e.id) : undefined}
                      style={{ top, height, borderLeftColor: color, background: `color-mix(in srgb, ${color} 26%, var(--bg-2))`, opacity: e.done ? 0.6 : 1, cursor: isApp ? 'pointer' : 'default' }}>
                      <div style={{ fontWeight: 700, lineHeight: 1.2 }}>{e.title}</div>
                      {height > 34 && <div className="ev-time">{fmt(e.start)}</div>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* AI advice panel */}
        <Card>
          <CardHead icon="sparkle" title="AI რჩევა — დროის გადანაწილება" />
          <p className="muted tiny" style={{ marginBottom: 14 }}>შენი მიზნების მიხედვით, როგორ გადაანაწილო დრო. ბლოკები კალენდარში თვითონ ჩაამატე.</p>
          {adv.loading && <div className="spinner" style={{ width: 24, height: 24, borderWidth: 2 }} />}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(adv.data?.advice ?? []).map((a, i) => (
              <div className="advice-item" key={i}>
                <span className="ai-badge"><Icon name="sparkle" style={{ width: 15, height: 15 }} /></span>
                <div>{a}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="legend">
        {Object.entries(CATS).map(([k, v]) => (
          <div key={k} className="legend-item"><span className="sw" style={{ background: v.raw }} />{v.name}</div>
        ))}
      </div>
      <p className="muted tiny" style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 7 }}>
        <Icon name="layers" style={{ width: 14, height: 14 }} />
        {connected ? 'დღის გეგმა და ბლოკები ავტომატურად სინქრონდება შენს Google Calendar-თან.' : 'Demo რეჟიმი — დღის გეგმა ჩანს. Google-თან დასაკავშირებლად იხ. README.'}
      </p>

      {showAdd && <CalAddForm onClose={() => setShowAdd(false)} onCreated={() => { setShowAdd(false); ev.reload(); }} />}
    </div>
  );
}

const CAT_OPTS: { id: Category; label: string }[] = [
  { id: 'physical', label: 'ფიზიკური' }, { id: 'skill', label: 'უნარი' }, { id: 'study', label: 'სწავლა' },
  { id: 'work', label: 'სამუშაო' }, { id: 'reading', label: 'კითხვა' }, { id: 'free', label: 'სხვა / დასვენება' },
];

const toHours = (s: string) => { const [h, m] = s.split(':').map(Number); return (h || 0) + (m || 0) / 60; };

function CalAddForm({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const data = useFetch(async () => {
    const [d, w, m] = await Promise.all([api.tasks('daily'), api.tasks('weekly'), api.tasks('monthly')]);
    return { daily: d.tasks, weekly: w.tasks, monthly: m.tasks };
  }, []);
  const all = [...(data.data?.daily ?? []), ...(data.data?.weekly ?? []), ...(data.data?.monthly ?? [])];

  const [sel, setSel] = useState('custom');
  const [customTitle, setCustomTitle] = useState('');
  const [cat, setCat] = useState<Category>('free');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [start, setStart] = useState('18:00');
  const [end, setEnd] = useState('19:00');
  const [busy, setBusy] = useState(false);

  function onPickTask(id: string) {
    setSel(id);
    const t = all.find((x) => x.id === id);
    if (t) setCat(t.cat);
  }

  async function submit() {
    const t = sel !== 'custom' ? all.find((x) => x.id === sel) : undefined;
    const title = t ? t.title : customTitle.trim();
    if (!title) return;
    setBusy(true);
    try {
      await api.createEvent({ title, cat: t ? t.cat : cat, date, start: toHours(start), end: toHours(end), taskId: t?.id, goalId: t?.goalId });
      onCreated();
    } finally { setBusy(false); }
  }

  return (
    <div className="modal-scrim left" onClick={onClose}>
      <div className="modal form-modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn modal-close" onClick={onClose}><Icon name="x" /></button>
        <h2>კალენდარში ჩასმა</h2>
        <p className="modal-sub">აირჩიე თასქი/გამოწვევა (ან ჩაწერე ახალი) და მიუთითე თარიღი + დაწყება/დასრულება. ზუსტად ამ დროზე დაიხატება (და Google-შიც გადავა).</p>

        <div className="field">
          <label>რა ჩავსვათ</label>
          <select className="select" value={sel} onChange={(e) => onPickTask(e.target.value)}>
            <option value="custom">✏️ ახალი ბლოკი (ჩაწერე)</option>
            {(data.data?.daily ?? []).length > 0 && (
              <optgroup label="დღის გეგმა">
                {data.data!.daily.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </optgroup>
            )}
            {(data.data?.weekly ?? []).length > 0 && (
              <optgroup label="კვირის გამოწვევები">
                {data.data!.weekly.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </optgroup>
            )}
            {(data.data?.monthly ?? []).length > 0 && (
              <optgroup label="თვის გამოწვევები">
                {data.data!.monthly.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </optgroup>
            )}
          </select>
        </div>

        {sel === 'custom' && (
          <div className="form-grid">
            <div className="field">
              <label>დასახელება</label>
              <input className="input" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="მაგ. შეხვედრა, გარბენა…" autoFocus />
            </div>
            <div className="field">
              <label>კატეგორია</label>
              <select className="select" value={cat} onChange={(e) => setCat(e.target.value as Category)}>
                {CAT_OPTS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
          </div>
        )}

        <div className="field">
          <label>თარიღი</label>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="form-grid">
          <div className="field">
            <label>დაწყება</label>
            <input className="input" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div className="field">
            <label>დასრულება</label>
            <input className="input" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>გაუქმება</button>
          <button className="btn btn-primary" onClick={submit} disabled={busy || (sel === 'custom' && !customTitle.trim())}><Icon name="check" />ჩასმა</button>
        </div>
      </div>
    </div>
  );
}
