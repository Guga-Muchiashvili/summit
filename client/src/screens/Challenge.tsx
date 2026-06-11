import { useState } from 'react';
import { useApp } from '../AppContext';
import { useFetch } from '../hooks';
import { api } from '../api';
import { Icon, Card, CardHead, XPTag, Check, Loading } from '../components';

export function Challenge() {
  const { go, applyResult } = useApp();
  const { data, loading } = useFetch(() => api.challengeToday(), []);
  const [read, setRead] = useState(false);
  const [done, setDone] = useState(false);

  if (loading || !data) return <Loading />;

  async function markRead() {
    const next = !read;
    setRead(next);
    if (next && !done && !data.done) {
      const resp = await api.challengeComplete();
      setDone(true);
      if (!resp.already) applyResult(resp, 'მასალა წაკითხულია!');
    }
  }

  async function skip() {
    const resp = await api.challengeSkip();
    applyResult(resp, 'გამოწვევა გამოტოვე');
    go('dashboard');
  }

  return (
    <div className="screen-enter">
      <div className="quiz-stage" style={{ maxWidth: 820 }}>
        <div className="hero-banner" style={{ marginBottom: 22 }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
              <span className="pill" style={{ background: 'rgba(255,140,66,0.15)', color: 'var(--accent-2)' }}><Icon name="bolt" style={{ width: 13, height: 13 }} />დღის გამოწვევა</span>
              <span className="pill" style={{ background: 'rgba(183,148,246,0.16)', color: 'var(--cat-lesson)' }}>{data.category}</span>
              <span className="pill"><Icon name="clock" style={{ width: 13, height: 13 }} />{data.minutes} წთ</span>
            </div>
            <h1 style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 10 }}>{data.title}</h1>
            <p style={{ fontSize: 15.5, color: 'var(--text-mid)', lineHeight: 1.6, maxWidth: 620 }}>{data.intro}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 18 }}>
              <XPTag value={data.xp} />
              <span className="muted tiny">დასრულებისთვის: წაიკითხე → გაიარე ვიქტორინა</span>
            </div>
          </div>
        </div>

        <Card style={{ marginBottom: 18 }}>
          <CardHead icon="book" title="სასწავლო მასალა" />
          <div className="reader">
            {data.paragraphs.map((p: string, i: number) => <p key={i} dangerouslySetInnerHTML={{ __html: p }} />)}
          </div>
          <div className="hr" />
          <label style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }} onClick={markRead}>
            <Check done={read || data.done} onClick={markRead} />
            <span style={{ fontWeight: 600, fontSize: 14.5 }}>წავიკითხე და მზად ვარ ვიქტორინისთვის</span>
          </label>
        </Card>

        <div style={{ marginBottom: 18 }}>
          <div className="advice-item">
            <span className="ai-badge"><Icon name="zap" style={{ width: 15, height: 15 }} /></span>
            <div><b style={{ color: 'var(--text-hi)' }}>დღის მარტივი გამოწვევა:</b> {data.dailyChallenge}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button className="btn btn-ghost" onClick={skip}>
            <Icon name="x" />გამოტოვება
            <span className="pill xp-tag neg" style={{ marginLeft: 4 }}>−15 XP</span>
          </button>
          <div style={{ flex: 1 }} />
          <button className="btn btn-primary btn-lg" disabled={!(read || data.done)} onClick={() => go('quiz')}>
            <Icon name="play" />ვიქტორინის დაწყება
          </button>
        </div>

        {data.done && (
          <div className="quiz-explain" style={{ marginTop: 18, borderLeftColor: 'var(--success)' }}>
            <b>✓ დღევანდელი მასალა წაკითხულია!</b> გაიარე ვიქტორინა ცოდნის შესამოწმებლად. ხვალ ახალი თემა გელოდება.
          </div>
        )}
      </div>
    </div>
  );
}
