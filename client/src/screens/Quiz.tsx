import { useState } from 'react';
import { useApp } from '../AppContext';
import { useFetch } from '../hooks';
import { api } from '../api';
import { Icon, Card, Confetti, Loading } from '../components';
import type { LearningTrack } from '../types';

export function Quiz() {
  const { go, applyResult, streak } = useApp();
  const { data, loading } = useFetch(() => api.learning(), []);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [correctCount, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<{ gained: number; track: LearningTrack; trackLevelUp: boolean } | null>(null);

  if (loading || !data) return <Loading />;
  const quiz = data.track.quiz;
  const total = quiz.questions.length;

  if (data.quizDoneToday && !finished) {
    return (
      <div className="screen-enter"><div className="quiz-stage">
        <Card style={{ textAlign: 'center', padding: 40 }}>
          <div className="modal-badge" style={{ margin: '0 auto 16px' }}><Icon name="check" style={{ color: '#fff' }} /></div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>დღის ქვიზი უკვე გაიარე ✓</h1>
          <p className="muted" style={{ margin: '10px 0 22px' }}>XP დღეში ერთხელ გროვდება — ხვალ ახალი თემა და ქვიზი დაგხვდება.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button className="btn btn-ghost" onClick={() => go('learning')}>კურსზე დაბრუნება</button>
            <button className="btn btn-primary" onClick={() => go('dashboard')}>მთავარზე <Icon name="arrowRight" /></button>
          </div>
        </Card>
      </div></div>
    );
  }

  if (total === 0) {
    return (
      <div className="screen-enter"><div className="quiz-stage">
        <Card style={{ textAlign: 'center', padding: 40 }}>
          <div className="empty-state"><Icon name="bolt" /><div>ამ თემაზე ვიქტორინა ჯერ მზად არ არის.</div></div>
          <button className="btn btn-primary" onClick={() => go('learning')}>კურსზე დაბრუნება</button>
        </Card>
      </div></div>
    );
  }

  const q = quiz.questions[idx];

  function choose(i: number) {
    if (answered) return;
    setSelected(i);
    setAnswered(true);
    if (i === q.answer) setCorrect((c) => c + 1);
  }

  async function next() {
    if (idx + 1 < total) {
      setIdx(idx + 1); setSelected(null); setAnswered(false);
    } else {
      const resp = await api.quizSubmit(correctCount);
      applyResult(resp, null);
      setResult({ gained: resp.gained, track: resp.track, trackLevelUp: resp.trackLevelUp });
      setFinished(true);
    }
  }

  if (finished && result) {
    const perfect = correctCount === total;
    return (
      <div className="screen-enter"><div className="quiz-stage">
        <Card className="pop-in" style={{ textAlign: 'center', padding: 40, position: 'relative', overflow: 'hidden' }}>
          <Confetti n={50} />
          <div className="modal-badge" style={{ position: 'relative', zIndex: 1 }}><Icon name="trophy" style={{ color: '#fff' }} /></div>
          <div className="pill" style={{ background: 'var(--accent-soft)', color: 'var(--accent)', margin: '0 auto 12px', position: 'relative', zIndex: 1 }}>
            <Icon name="arrowUp" style={{ width: 13, height: 13 }} />{result.track.name} · დონე {result.track.level}{result.trackLevelUp ? ' ⬆' : ''}
          </div>
          <h1 style={{ fontSize: 30, fontWeight: 700, position: 'relative', zIndex: 1 }}>ვიქტორინა დასრულდა!</h1>
          <p className="muted" style={{ margin: '8px 0 22px', position: 'relative', zIndex: 1 }}>
            {perfect ? 'სრულყოფილი შედეგი — ყველა პასუხი სწორია! 🎉' : 'შესანიშნავი მუშაობა, განაგრძე ასე!'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginBottom: 26, position: 'relative', zIndex: 1, flexWrap: 'wrap' }}>
            <div className="stat-tile" style={{ minWidth: 130 }}><div className="v" style={{ color: 'var(--success)' }}>{correctCount}/{total}</div><div className="l">სწორი პასუხი</div></div>
            <div className="stat-tile" style={{ minWidth: 130 }}><div className="v" style={{ color: 'var(--xp)' }}>+{result.gained}</div><div className="l">მოპოვებული XP</div></div>
            <div className="stat-tile" style={{ minWidth: 130 }}><div className="v" style={{ color: 'var(--flame)' }}>{streak}🔥</div><div className="l">სტრიკი</div></div>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', position: 'relative', zIndex: 1 }}>
            <button className="btn btn-ghost" onClick={() => go('learning')}>კურსზე დაბრუნება</button>
            <button className="btn btn-primary btn-lg" onClick={() => go('dashboard')}>მთავარზე <Icon name="arrowRight" /></button>
          </div>
        </Card>
      </div></div>
    );
  }

  return (
    <div className="screen-enter"><div className="quiz-stage">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <button className="btn btn-ghost" style={{ padding: '8px 14px' }} onClick={() => go('challenge')}><Icon name="x" /></button>
        <span className="pill" style={{ background: 'rgba(183,148,246,0.16)', color: 'var(--cat-lesson)' }}>{quiz.topic}</span>
        <span className="muted tiny" style={{ fontWeight: 700 }}>კითხვა {idx + 1} / {total}</span>
      </div>

      <div className="quiz-progress">
        {quiz.questions.map((_, i) => (
          <div className="seg" key={i}><div className="f" style={{ width: i < idx ? '100%' : i === idx && answered ? '100%' : i === idx ? '40%' : '0%' }} /></div>
        ))}
      </div>

      <div className="quiz-q">{q.q}</div>
      <div className="quiz-opts">
        {q.options.map((opt, i) => {
          let cls = 'quiz-opt';
          if (answered) { if (i === q.answer) cls += ' correct'; else if (i === selected) cls += ' wrong'; }
          return (
            <button key={i} className={cls} disabled={answered} onClick={() => choose(i)}>
              <span className="key">{['ა', 'ბ', 'გ', 'დ'][i]}</span>
              <span style={{ flex: 1 }}>{opt}</span>
              {answered && i === q.answer && <Icon name="check" style={{ width: 20, height: 20, color: 'var(--success)' }} />}
              {answered && i === selected && i !== q.answer && <Icon name="x" style={{ width: 20, height: 20, color: 'var(--danger)' }} />}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="quiz-explain">
          <b>{selected === q.answer ? '✓ სწორია! ' : '✗ სწორი პასუხი: ' + q.options[q.answer] + '. '}</b>
          {q.explain}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 22 }}>
        <button className="btn btn-primary btn-lg" disabled={!answered} onClick={next}>
          {idx + 1 < total ? 'შემდეგი კითხვა' : 'შედეგების ნახვა'} <Icon name="arrowRight" />
        </button>
      </div>
    </div></div>
  );
}
