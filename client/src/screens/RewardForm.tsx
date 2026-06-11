import { useState } from 'react';
import { api } from '../api';
import { Icon } from '../components';
import type { Reward, RankId } from '../types';

const EMOJIS = ['🐴', '🔫', '🎬', '🌴', '💆', '🎟️', '✈️', '🎮', '🍔', '🏔️', '🎸', '📚', '⚽', '🏝️', '🛍️', '🎯'];
const TIERS: { id: RankId; label: string }[] = [
  { id: 'bronze', label: 'ბრინჯაო' },
  { id: 'silver', label: 'ვერცხლი' },
  { id: 'gold', label: 'ოქრო' },
  { id: 'platinum', label: 'პლატინა' },
  { id: 'diamond', label: 'ბრილიანტი' },
];

export function RewardForm({ reward, onClose, onSaved }: { reward?: Reward; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(reward?.title ?? '');
  const [sub, setSub] = useState(reward?.sub ?? '');
  const [emoji, setEmoji] = useState(reward?.emoji ?? '🎁');
  const [tier, setTier] = useState<RankId>(reward?.tier ?? 'silver');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!title.trim()) return;
    setBusy(true);
    try {
      if (reward) await api.updateReward(reward.id, { title: title.trim(), sub, emoji, tier });
      else await api.addReward({ title: title.trim(), sub, emoji, tier });
      onSaved();
    } finally { setBusy(false); }
  }

  return (
    <div className="modal-scrim left" onClick={onClose}>
      <div className="modal form-modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn modal-close" onClick={onClose}><Icon name="x" /></button>
        <h2>{reward ? 'ჯილდოს რედაქტირება' : 'ახალი ნამდვილი ჯილდო'}</h2>
        <p className="modal-sub">განსაზღვრე რეალური აქტივობა, რომელსაც რანგის აწევისას გახსნი. რაც მაღალია tier, მით უკეთესი ჯილდო.</p>
        <div className="field">
          <label>დასახელება</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="მაგ. ცხენით ჯირითი, Airsoft…" autoFocus />
        </div>
        <div className="field">
          <label>აღწერა</label>
          <input className="input" value={sub} onChange={(e) => setSub(e.target.value)} placeholder="მაგ. შაბათ-კვირის თავგადასავალი" />
        </div>
        <div className="field">
          <label>ემოჯი</label>
          <div className="emoji-grid">
            {EMOJIS.map((e) => (
              <div key={e} className={'emoji-pick' + (emoji === e ? ' sel' : '')} onClick={() => setEmoji(e)}>{e}</div>
            ))}
          </div>
        </div>
        <div className="field">
          <label>რანგი (tier)</label>
          <select className="select" value={tier} onChange={(e) => setTier(e.target.value as RankId)}>
            {TIERS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>გაუქმება</button>
          <button className="btn btn-primary" onClick={submit} disabled={busy || !title.trim()}><Icon name="check" />{reward ? 'შენახვა' : 'დამატება'}</button>
        </div>
      </div>
    </div>
  );
}
