'use client';

import { Baby, CalendarHeart, CakeSlice, HeartHandshake, Settings2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { dateLabel, daysBetween, journalMilestones, type JournalProfile, type PastChild } from '@/lib/journal';

export function JournalProfileCard({ profile, today, onSave, onFarewell }: { profile: JournalProfile; today: string; onSave: (profile: JournalProfile) => Promise<void>; onFarewell: (left: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [left, setLeft] = useState(today);
  const [busy, setBusy] = useState(false);
  const hasDates = Boolean(profile.arrival || profile.birthday);
  const hasProfile = hasDates || Boolean(profile.nickname);
  const arrivalDays = profile.arrival ? daysBetween(profile.arrival, today) : null;
  const birthdayDays = profile.birthday ? daysBetween(profile.birthday, today) : null;
  return (
    <section className="dashboard-panel journal-profile" aria-labelledby="journal-profile-title">
      <div className="journal-profile-header">
        <span className="icon-box"><Baby size={22} aria-hidden="true" /></span>
        <h2 id="journal-profile-title">{profile.nickname || '아이 정보'}</h2>
        {!editing && !leaving && <button type="button" className="text-link" onClick={() => setEditing(true)}><Settings2 size={16} aria-hidden="true" /> {hasProfile ? '아이 정보 수정' : '아이 정보 설정'}</button>}
      </div>
      {!editing && (hasDates ? <dl className="journal-counters">
        {arrivalDays !== null && <div><dt><CalendarHeart size={17} aria-hidden="true" /> 우리 집에 온 지</dt><dd>{arrivalDays === 0 ? '오늘 왔어요' : `${arrivalDays.toLocaleString('ko-KR')}일`}</dd></div>}
        {birthdayDays !== null && <div><dt><CakeSlice size={17} aria-hidden="true" /> 태어난 지</dt><dd>{birthdayDays.toLocaleString('ko-KR')}일</dd></div>}
      </dl> : <p className="journal-hint">집에 온 날을 넣으면 일주일과 한 달이 언제인지 볼 수 있어요.</p>)}
      {!editing && !leaving && hasProfile && <button type="button" className="text-link journal-farewell-link" onClick={() => { setLeft(today); setLeaving(true); }}><HeartHandshake size={16} aria-hidden="true" /> 위탁자녀 추가</button>}
      {leaving && <div className="journal-farewell">
        <p><strong>새 위탁자녀를 추가할까요?</strong> {profile.nickname || '지금 아이'}의 기록과 사진은 ‘우리 집 위탁자녀’에 그대로 남고, 이어서 새 아이 정보를 입력할 수 있어요.</p>
        <label className="journal-field"><span>{profile.nickname || '지금 아이'}와 함께한 마지막 날</span><input type="date" value={left} min={profile.arrival || undefined} max={today} onChange={(event) => setLeft(event.target.value)} /></label>
        <div className="journal-form-actions"><button type="button" className="button outline" disabled={busy} onClick={() => setLeaving(false)}>취소</button><button type="button" className="button primary" disabled={busy || !left || left > today || Boolean(profile.arrival && left < profile.arrival)} onClick={async () => { setBusy(true); try { await onFarewell(left); setLeaving(false); } finally { setBusy(false); } }}>{busy ? '저장 중' : '추가하기'}</button></div>
      </div>}
      {editing && <JournalProfileForm profile={profile} today={today} onCancel={() => setEditing(false)} onSave={async (updated) => { await onSave(updated); setEditing(false); }} />}
    </section>
  );
}

function JournalProfileForm({ profile, today, onCancel, onSave }: { profile: JournalProfile; today: string; onCancel: () => void; onSave: (profile: JournalProfile) => Promise<void> }) {
  const [nickname, setNickname] = useState(profile.nickname);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const arrival = String(fields.get('arrival') || '');
    const birthday = String(fields.get('birthday') || '');
    if (arrival > today || birthday > today) { setError('오늘까지의 날짜를 골라 주세요.'); return; }
    if (birthday && arrival && birthday > arrival) { setError('태어난 날은 집에 온 날과 같거나 그보다 앞서야 해요.'); return; }
    setError('');
    setSaving(true);
    try {
      await onSave({ nickname: nickname.trim(), arrival, birthday });
    } catch {
      setError('아이 정보를 저장하지 못했어요. 다시 시도해 주세요.');
      setSaving(false);
    }
  }

  return (
    <form className="journal-profile-form" onSubmit={submit} aria-busy={saving}>
      <div className="journal-profile-fields">
        <label className="journal-field"><span>애칭 <small>선택</small></span><input type="text" value={nickname} maxLength={24} autoComplete="off" placeholder="예: 콩이" onChange={(event) => setNickname(event.target.value)} /></label>
        <label className="journal-field"><span>우리 집에 온 날 <small>선택</small></span><input type="date" name="arrival" defaultValue={profile.arrival} max={today} /></label>
        <label className="journal-field"><span>태어난 날 <small>선택</small></span><input type="date" name="birthday" defaultValue={profile.birthday} max={today} /></label>
      </div>
      {error && <p className="journal-error" role="alert">{error}</p>}
      <div className="journal-form-actions"><button type="button" className="button outline" disabled={saving} onClick={onCancel}>취소</button><button type="submit" className="button primary" disabled={saving}>{saving ? '저장 중' : '아이 정보 저장'}</button></div>
    </form>
  );
}

export function JournalMilestones({ arrival, today, disabled, onRecord }: { arrival: string; today: string; disabled: boolean; onRecord: (date: string, note: string) => void }) {
  return (
    <section className="dashboard-panel journal-milestones" aria-labelledby="journal-milestones-title">
      <div className="panel-heading"><h2 id="journal-milestones-title"><CalendarHeart size={20} aria-hidden="true" /> 함께 챙기는 날</h2></div>
      <ul>
        {journalMilestones(arrival).map(({ label, date }) => {
          const until = daysBetween(today, date);
          return <li key={label}>
            <div><strong>{label}</strong><time dateTime={date}>{dateLabel(date)}</time></div>
            {until > 0 ? <span className="milestone-status" aria-label={`${until}일 남음`}>D-{until}</span> : <button type="button" className="text-link" disabled={disabled} aria-label={`${label} 기념 남기기`} onClick={() => onRecord(date, label)}>{until === 0 ? '오늘 기념하기' : '기념 남기기'}</button>}
          </li>;
        })}
      </ul>
    </section>
  );
}

export function PastChildren({ past, disabled, onBrowse }: { past: PastChild[]; disabled: boolean; onBrowse: (month: string) => void }) {
  return (
    <section className="dashboard-panel journal-past" aria-labelledby="journal-past-title">
      <div className="panel-heading"><h2 id="journal-past-title"><HeartHandshake size={20} aria-hidden="true" /> 우리 집 위탁자녀</h2></div>
      <ul>
        {past.map((child, index) => <li key={`${child.left}-${index}`}>
          <div><strong>{child.nickname || '위탁자녀'}</strong><span>{child.arrival ? `${child.arrival.replaceAll('-', '.')} ~ ${child.left.replaceAll('-', '.')} · ${(daysBetween(child.arrival, child.left) + 1).toLocaleString('ko-KR')}일` : `${child.left.replaceAll('-', '.')}까지`}</span></div>
          <button type="button" className="text-link" disabled={disabled} onClick={() => onBrowse(child.left.slice(0, 7))}>기록 보기</button>
        </li>)}
      </ul>
    </section>
  );
}
