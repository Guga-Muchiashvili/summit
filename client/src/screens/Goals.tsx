import { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { useFetch } from '../hooks';
import { api } from '../api';
import { Icon, Card, CardHead, XPTag, Check, Loading, catColor, catName } from '../components';
import type { Goal, Task, Category, GoalType } from '../types';

const GOAL_LEVELS = [
  { id: 'q', label: 'მიზნები' },
  { id: 'm', label: 'თვიური' },
  { id: 'w', label: 'კვირეული' },
  { id: 'd', label: 'დღიური' },
] as const;

const CAT_OPTS: { id: Category; label: string }[] = [
  { id: 'physical', label: 'ფიზიკური' },
  { id: 'skill', label: 'უნარი' },
  { id: 'study', label: 'სწავლა' },
  { id: 'lesson', label: 'გაკვეთილი/ცოდნა' },
  { id: 'reading', label: 'კითხვა' },
  { id: 'work', label: 'სამუშაო' },
  { id: 'free', label: 'სხვა / გასვლა / დასვენება' },
];
const HORIZONS: { id: 'month' | 'quarter'; label: string }[] = [
  { id: 'month', label: '1 თვე' },
  { id: 'quarter', label: '3 თვე' },
];
const TYPE_OPTS: { id: GoalType; label: string; hint: string }[] = [
  { id: 'metric', label: 'გაზომვადი', hint: 'ჯამური სამიზნე (მაგ. 50კმ / 50 000 ნაბიჯი) — progress bar' },
  { id: 'daily', label: 'ყოველდღიური', hint: 'განმეორებადი ქმედება (მაგ. 5კმ ყოველდღე) — X/Y დღე' },
  { id: 'simple', label: 'მარტივი', hint: 'ეტაპები/checklist, გაზომვის გარეშე' },
];
const TYPE_LABEL: Record<GoalType, string> = { metric: 'გაზომვადი', daily: 'ყოველდღიური', simple: 'მარტივი' };

export function Goals() {
  const { applyResult, pushToast, go } = useApp();
  const { data, loading, reload } = useFetch(() => api.goals(), []);
  const [level, setLevel] = useState<string>(() => {
    const t = localStorage.getItem('summit_goals_tab');
    if (t) { localStorage.removeItem('summit_goals_tab'); return t; }
    return 'q';
  });
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [showForm, setShowForm] = useState(false);
  const [showTask, setShowTask] = useState(false);
  const sug = useFetch(() => api.goalSuggestions(), []);
  const [formInit, setFormInit] = useState<{ title: string; cat: Category; type: GoalType } | null>(null);
  const [taskScope, setTaskScope] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const [quarter, setQuarter] = useState<Goal[]>([]);
  const [monthly, setMonthly] = useState<Task[]>([]);
  const [weekly, setWeekly] = useState<Task[]>([]);
  const [daily, setDaily] = useState<Task[]>([]);

  useEffect(() => {
    if (!data) return;
    setQuarter(data.quarter); setMonthly(data.monthly); setWeekly(data.weekly); setDaily(data.daily);
    if (data.quarter[0]) setOpen((o) => ({ ...o, [data.quarter[0].id]: o[data.quarter[0].id] ?? true }));
  }, [data]);

  if (loading || !data) return <Loading />;

  const setList = (scope: string) => (scope === 'monthly' ? setMonthly : scope === 'weekly' ? setWeekly : setDaily);

  async function toggle(t: Task, scope: string) {
    const resp = await api.completeTask(t.id);
    setList(scope)((p) => p.map((x) => (x.id === t.id ? { ...x, done: resp.done } : x)));
    applyResult(resp, resp.done ? 'ამოცანა შესრულდა!' : 'ამოცანა გაუქმდა');
    reload();
  }
  async function reroll(t: Task, scope: string) {
    const resp = await api.rerollTask(t.id);
    if ('error' in resp) { pushToast(resp.error === 'max-rerolls' ? 'შეცვლის ლიმიტი ამოიწურა (3/3)' : 'შეცვლა ვერ მოხერხდა'); return; }
    setList(scope)((p) => p.map((x) => (x.id === t.id ? { ...x, ...resp.task } : x)));
    pushToast('თემა შეიცვალა · დარჩა ' + (resp.task.rerollsLeft ?? 0));
  }
  async function removeGoal(id: string) { await api.deleteGoal(id); reload(); }
  async function delTask(id: string) { await api.deleteTask(id); setDaily((p) => p.filter((x) => x.id !== id)); }
  function patchGoal(g: Goal) { setQuarter((q) => q.map((x) => (x.id === g.id ? { ...x, ...g } : x))); }

  async function logMetric(g: Goal, amount: number) {
    if (!amount) return;
    const r = await api.logProgress(g.id, amount);
    patchGoal(r.goal);
    pushToast(`+${amount} ${g.unit} ჩაიწერა`);
  }
  async function toggleMs(g: Goal, index: number) {
    const r = await api.toggleMilestone(g.id, index);
    patchGoal(r.goal);
  }

  function TaskCard({ t, scope }: { t: Task; scope: string }) {
    return (
      <div className="goal-card" style={{ padding: '16px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          {t.goalTitle && <span className="pill" style={{ background: `color-mix(in srgb, ${catColor(t.cat)} 18%, transparent)`, color: catColor(t.cat) }}>{t.goalTitle}</span>}
          {t.kind === 'challenge' && <span className="kind-chip" style={{ background: 'rgba(255,140,66,0.15)', color: 'var(--accent-2)' }}>გამოწვევა</span>}
          {t.kind === 'learning' && <span className="kind-chip" style={{ background: 'rgba(183,148,246,0.15)', color: 'var(--cat-lesson)' }}>სწავლა</span>}
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
            <XPTag value={t.xp} />
            <Check done={t.done} onClick={() => toggle(t, scope)} />
          </div>
        </div>
        <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 12, textDecoration: t.done ? 'line-through' : 'none', opacity: t.done ? 0.6 : 1 }}>{t.title}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="muted tiny" style={{ flex: 1 }}>{t.sub} · {catName(t.cat)}</span>
          <button className="reroll-btn" disabled={(t.rerollsLeft ?? 0) <= 0} onClick={() => reroll(t, scope)} title="თემა არ მომწონს — შემიცვალე">
            <Icon name="refresh" />შეცვლა {(t.rerollsLeft ?? 0)}/3
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen-enter">
      <div className="page-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1>მიზნები</h1>
          <p>დაწერე მიზანი — AI დაშლის ნაბიჯებად. ტიპის მიხედვით პროგრესი ავტომატურად აღირიცხება.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={() => { setTaskScope(level === 'w' ? 'weekly' : level === 'm' ? 'monthly' : 'daily'); setShowTask(true); }}><Icon name="plus" />ახალი თასქი</button>
          <button className="btn btn-primary" onClick={() => { setFormInit(null); setShowForm(true); }}><Icon name="plus" />ახალი მიზანი</button>
        </div>
      </div>

      {/* AI რჩევები — რა მიზნები დაამატო */}
      <div className="advice-item" style={{ marginBottom: 18, flexWrap: 'wrap' }}>
        <span className="ai-badge"><Icon name="sparkle" style={{ width: 15, height: 15 }} /></span>
        <div style={{ flex: 1, minWidth: 200 }}>
          <b style={{ color: 'var(--text-hi)' }}>AI გირჩევს:</b> დააჭირე იდეას, რომ სწრაფად დაამატო
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {(sug.data?.suggestions ?? []).map((s, i) => (
              <button key={i} className="reroll-btn" onClick={() => { setFormInit(s); setShowForm(true); }}>
                <Icon name="plus" />{s.title}
              </button>
            ))}
            {sug.loading && <span className="muted tiny">იტვირთება…</span>}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
        <div className="level-tabs">
          {GOAL_LEVELS.map((l) => (
            <button key={l.id} className={'level-tab' + (level === l.id ? ' active' : '')} onClick={() => setLevel(l.id)}>{l.label}</button>
          ))}
        </div>
        <span className="muted tiny" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="layers" style={{ width: 14, height: 14 }} /> 3 თვე → თვე → კვირა → დღე
        </span>
      </div>

      {level === 'q' && (
        <div className="grid" style={{ gridTemplateColumns: '1fr' }}>
          {quarter.length === 0 && (
            <div className="empty-state"><Icon name="target" /><div>ჯერ მიზანი არ გაქვს. დააჭირე „ახალი მიზანი“ — AI დაგიშლის მას ეტაპებად და კალენდარშიც გადაიტანს.</div></div>
          )}
          {quarter.map((g) => {
            const isOpen = open[g.id];
            const pct = g.pct ?? 0;
            return (
              <div className="goal-card" key={g.id}>
                <div className="goal-head" onClick={() => setOpen((o) => ({ ...o, [g.id]: !o[g.id] }))}>
                  <Icon name="chevron" className={'chev' + (isOpen ? ' open' : '')} style={{ width: 18, height: 18 }} />
                  <div className="goal-icon" style={{ background: `color-mix(in srgb, ${catColor(g.cat)} 18%, transparent)`, color: catColor(g.cat) }}>
                    <Icon name={g.icon} />
                  </div>
                  <div className="goal-info">
                    <div className="t">{g.title}</div>
                    <div className="d">
                      <span className="kind-chip" style={{ background: 'var(--bg-3)', color: 'var(--text-mid)', marginRight: 8 }}>{TYPE_LABEL[g.type]}</span>
                      {g.type === 'metric' && `${g.current}/${g.targetAmount} ${g.unit}`}
                      {g.type === 'daily' && `${g.daysDone}/${g.daysTarget} დღე`}
                      {g.type === 'simple' && `${g.milestones.filter((m) => m.done).length}/${g.milestones.length} ეტაპი`}
                    </div>
                  </div>
                  <div className="goal-pct" style={{ color: catColor(g.cat) }}>{pct}%</div>
                  <button className="icon-btn" style={{ width: 32, height: 32, marginLeft: 6 }} title="მიზნის წაშლა"
                    onClick={(e) => { e.stopPropagation(); removeGoal(g.id); }}>
                    <Icon name="trash" style={{ width: 15, height: 15 }} />
                  </button>
                </div>
                <div className="goal-prog"><div className="f" style={{ width: pct + '%', background: catColor(g.cat) }} /></div>
                {isOpen && (
                  <div className="goal-children">
                    {g.type === 'metric' && <MetricLog goal={g} onLog={logMetric} />}
                    {g.type === 'simple' && g.milestones.map((m, i) => (
                      <div className="sub-goal" key={i} style={{ cursor: 'pointer' }} onClick={() => toggleMs(g, i)}>
                        <Check done={m.done} onClick={() => toggleMs(g, i)} />
                        <span style={{ flex: 1, fontWeight: 500, fontSize: 14, textDecoration: m.done ? 'line-through' : 'none', opacity: m.done ? 0.6 : 1 }}>{m.title}</span>
                      </div>
                    ))}
                    {g.breakdown.months.map((c, i) => (
                      <div className="sub-goal" key={'m' + i}>
                        <Icon name="target" style={{ width: 16, height: 16, color: catColor(g.cat) }} />
                        <span style={{ flex: 1, fontWeight: 500, fontSize: 14 }}>{c.title}</span>
                      </div>
                    ))}
                    {g.breakdown.advice && (
                      <div className="advice-item" style={{ marginTop: 6 }}>
                        <span className="ai-badge"><Icon name="sparkle" style={{ width: 16, height: 16 }} /></span>
                        <div><b style={{ color: 'var(--text-hi)' }}>AI რჩევა (კალენდარი):</b> {g.breakdown.advice}</div>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                      <button className="reroll-btn" onClick={() => removeGoal(g.id)}><Icon name="trash" />წაშლა</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {level === 'm' && <CascadeGrid items={monthly} scope="monthly" TaskCard={TaskCard} />}
      {level === 'w' && <CascadeGrid items={weekly} scope="weekly" TaskCard={TaskCard} />}
      {level === 'd' && (
        <Card>
          <CardHead icon="calendar" title="დღევანდელი ამოცანები" action={<button className="btn btn-primary" style={{ padding: '6px 12px' }} onClick={() => setShowTask(true)}><Icon name="plus" />ახალი თასქი</button>} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {daily.length === 0 && <div className="muted tiny">დღევანდელი ამოცანები ჯერ არ არის — დაამატე მიზანი ან საკუთარი თასქი.</div>}
            {daily.map((t) => (
              <div className={'task' + (t.done ? ' done' : '')} key={t.id}>
                <span className="time">{t.time}</span>
                <span className="cat-bar" style={{ background: catColor(t.cat) }} />
                <div style={{ flex: 1 }}><div className="task-title">{t.title}</div><div className="task-sub">{t.sub} · {catName(t.cat)}</div></div>
                <XPTag value={t.xp} />
                <Check done={t.done} onClick={() => toggle(t, 'daily')} />
                <button className="icon-btn" style={{ width: 30, height: 30 }} title="წაშლა" onClick={() => delTask(t.id)}><Icon name="trash" style={{ width: 14, height: 14 }} /></button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {showForm && <GoalForm init={formInit} onClose={() => setShowForm(false)} onCreated={() => { setShowForm(false); reload(); sug.reload(); }} />}
      {showTask && <TaskForm initialScope={taskScope} onClose={() => setShowTask(false)} onCreated={() => { setShowTask(false); reload(); }} />}
    </div>
  );
}

function TaskForm({ initialScope = 'daily', onClose, onCreated }: { initialScope?: 'daily' | 'weekly' | 'monthly'; onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState<Category>('free');
  const [scope, setScope] = useState<'daily' | 'weekly' | 'monthly'>(initialScope);
  const [xp, setXp] = useState('20');
  const [time, setTime] = useState('');
  const [busy, setBusy] = useState(false);

  const SCOPES: { id: 'daily' | 'weekly' | 'monthly'; label: string }[] = [
    { id: 'daily', label: 'დღიური' }, { id: 'weekly', label: 'კვირეული' }, { id: 'monthly', label: 'თვიური' },
  ];

  async function submit() {
    if (!title.trim()) return;
    setBusy(true);
    try {
      await api.createTask({ scope, title: title.trim(), cat, xp: Number(xp) || 20, time: time.trim() || undefined });
      onCreated();
    } finally { setBusy(false); }
  }

  return (
    <div className="modal-scrim left" onClick={onClose}>
      <div className="modal form-modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn modal-close" onClick={onClose}><Icon name="x" /></button>
        <h2>ახალი ამოცანა</h2>
        <p className="modal-sub">დაამატე საკუთარი ამოცანა — შესრულებაზე XP მიიღებ.</p>
        <div className="field">
          <label>ამოცანა</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="მაგ. დარეკე ექიმთან, წაიკითხე 10 გვერდი…" autoFocus />
        </div>
        <div className="field">
          <label>პერიოდი</label>
          <div className="level-tabs" style={{ display: 'flex' }}>
            {SCOPES.map((s) => (
              <button key={s.id} className={'level-tab' + (scope === s.id ? ' active' : '')} style={{ flex: 1 }} onClick={() => setScope(s.id)}>{s.label}</button>
            ))}
          </div>
        </div>
        <div className="form-grid">
          <div className="field">
            <label>კატეგორია</label>
            <select className="select" value={cat} onChange={(e) => setCat(e.target.value as Category)}>
              {CAT_OPTS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label>XP</label>
            <input className="input" type="number" value={xp} onChange={(e) => setXp(e.target.value)} placeholder="20" />
          </div>
        </div>
        {scope === 'daily' && (
          <div className="field">
            <label>დრო (არასავალდებულო)</label>
            <input className="input" value={time} onChange={(e) => setTime(e.target.value)} placeholder="მაგ. 18:00" />
          </div>
        )}
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>გაუქმება</button>
          <button className="btn btn-primary" onClick={submit} disabled={busy || !title.trim()}><Icon name="plus" />დამატება</button>
        </div>
      </div>
    </div>
  );
}

function MetricLog({ goal, onLog }: { goal: Goal; onLog: (g: Goal, amount: number) => void }) {
  const [val, setVal] = useState('');
  return (
    <div className="sub-goal" style={{ gap: 10 }}>
      <Icon name="trend" style={{ width: 16, height: 16, color: catColor(goal.cat) }} />
      <span style={{ flex: 1, fontWeight: 600, fontSize: 14 }}>
        {goal.current}/{goal.targetAmount} {goal.unit} <span className="muted tiny">· დღიური ულუფა {goal.dailyAmount} {goal.unit}</span>
      </span>
      <input className="input" style={{ width: 90, padding: '7px 10px' }} type="number" placeholder={'+' + goal.unit} value={val} onChange={(e) => setVal(e.target.value)} />
      <button className="btn btn-soft" style={{ padding: '7px 12px' }} onClick={() => { onLog(goal, Number(val) || 0); setVal(''); }}><Icon name="plus" />ჩაწერა</button>
    </div>
  );
}

function CascadeGrid({ items, scope, TaskCard }: { items: Task[]; scope: string; TaskCard: (p: { t: Task; scope: string }) => JSX.Element }) {
  if (!items.length) return <div className="empty-state"><Icon name="bolt" /><div>ამ პერიოდის გამოწვევა ჯერ არ არის.</div></div>;
  return (
    <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
      {items.map((t) => <TaskCard key={t.id} t={t} scope={scope} />)}
    </div>
  );
}

function GoalForm({ init, onClose, onCreated }: { init?: { title: string; cat: Category; type: GoalType } | null; onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState(init?.title ?? '');
  const [cat, setCat] = useState<Category>(init?.cat ?? 'physical');
  const [type, setType] = useState<GoalType>(init?.type ?? 'metric');
  const [horizon, setHorizon] = useState<'month' | 'quarter'>('month');
  const [targetAmount, setTargetAmount] = useState('');
  const [unit, setUnit] = useState('');
  const [milestones, setMilestones] = useState('');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!title.trim()) return;
    setBusy(true);
    try {
      await api.createGoal({
        title: title.trim(), cat, type, horizon,
        targetAmount: targetAmount ? Number(targetAmount) : undefined,
        unit: unit.trim() || undefined,
        milestones: type === 'simple' ? milestones.split('\n').map((s) => s.trim()).filter(Boolean) : undefined,
        desc: desc.trim() || undefined,
      });
      onCreated();
    } finally { setBusy(false); }
  }

  return (
    <div className="modal-scrim left" onClick={onClose}>
      <div className="modal form-modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn modal-close" onClick={onClose}><Icon name="x" /></button>
        <h2>ახალი მიზანი</h2>
        <p className="modal-sub">დაწერე მიზანი — AI დაშლის ნაბიჯებად, შექმნის დღიურ ამოცანებს და კალენდარშიც გადაიტანს.</p>
        <div className="field">
          <label>მიზანი</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="მაგ. 50კმ სირბილი თვეში / ყოველდღე 5კმ" autoFocus />
        </div>
        <div className="field">
          <label>ტიპი</label>
          <div className="level-tabs" style={{ display: 'flex' }}>
            {TYPE_OPTS.map((t) => (
              <button key={t.id} className={'level-tab' + (type === t.id ? ' active' : '')} style={{ flex: 1 }} onClick={() => setType(t.id)}>{t.label}</button>
            ))}
          </div>
          <span className="muted tiny" style={{ marginTop: 4 }}>{TYPE_OPTS.find((t) => t.id === type)?.hint}</span>
        </div>
        <div className="field">
          <label>ხანგრძლივობა</label>
          <div className="level-tabs" style={{ display: 'flex' }}>
            {HORIZONS.map((h) => (
              <button key={h.id} className={'level-tab' + (horizon === h.id ? ' active' : '')} style={{ flex: 1 }} onClick={() => setHorizon(h.id)}>{h.label}</button>
            ))}
          </div>
        </div>
        <div className="form-grid">
          <div className="field">
            <label>კატეგორია</label>
            <select className="select" value={cat} onChange={(e) => setCat(e.target.value as Category)}>
              {CAT_OPTS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          {type !== 'simple' && (
            <div className="field">
              <label>{type === 'metric' ? 'ჯამური სამიზნე' : 'დღიური რაოდენობა'}</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="input" type="number" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder={type === 'metric' ? '50' : '5'} />
                <input className="input" style={{ width: 110 }} value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="ერთეული (კმ)" />
              </div>
            </div>
          )}
        </div>
        {type === 'simple' && (
          <div className="field">
            <label>ეტაპები (თითო ხაზზე)</label>
            <textarea className="textarea" value={milestones} onChange={(e) => setMilestones(e.target.value)} placeholder={'10კმ უწყვეტად\n15კმ ტემპით\n21კმ სრული'} />
          </div>
        )}
        <div className="field">
          <label>აღწერა (არასავალდებულო)</label>
          <input className="input" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="რატომ არის მნიშვნელოვანი?" />
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>გაუქმება</button>
          <button className="btn btn-primary" onClick={submit} disabled={busy || !title.trim()}>
            {busy ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> AI გენერაცია…</> : <><Icon name="sparkle" />შექმნა</>}
          </button>
        </div>
      </div>
    </div>
  );
}
