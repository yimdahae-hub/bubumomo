'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { ArrowRight, MapPin, Pencil, Phone, Sprout } from 'lucide-react';
import { developmentStages, hasDevelopmentGuide } from '@/data/development-guides';
import { fosterCentersIn } from '@/data/foster-centers';
import { childStage, monthsSince } from '@/lib/child-stage';
import { ages, supportPhone, supportTel } from '@/lib/content';
import { useHousehold } from '@/lib/household';
import { dateKey, daysBetween } from '@/lib/journal';
import { districtsIn, getRegion, provinces, regionLabel, regionalSupportHref, wholeCity } from '@/lib/regions';

/** The home card that turns the child's birthday and the family's region into "what matters for us right now". */
export function HomeToday() {
  const { ready, profile, region, save } = useHousehold();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ nickname: '', birthday: '', province: '', district: '' });

  const months = profile.birthday ? monthsSince(profile.birthday) : undefined;
  const child = months === undefined ? undefined : childStage(months);
  const guide = child?.stage && hasDevelopmentGuide(child.age) ? developmentStages[child.age].find(({ id }) => id === child.stage) : undefined;
  const together = profile.arrival ? daysBetween(profile.arrival, dateKey()) + 1 : undefined;
  const centers = region ? fosterCentersIn(region.province) : [];
  const empty = !child && !region;

  function startEditing() {
    setDraft({ nickname: profile.nickname, birthday: profile.birthday, province: region?.province ?? '', district: region?.district ?? '' });
    setEditing(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await save({ ...profile, nickname: draft.nickname.trim(), birthday: draft.birthday }, getRegion(draft.province, draft.district));
    setEditing(false);
  }

  if (!ready) return <section className="dashboard-panel home-today" aria-busy="true"><div className="panel-heading"><h2>우리 집 맞춤 안내</h2></div><p className="answer-note">불러오는 중이에요.</p></section>;

  return (
    <section className="dashboard-panel home-today" aria-labelledby="home-today-heading">
      <div className="panel-heading">
        <h2 id="home-today-heading">{child ? `${profile.nickname || '우리 아이'}, ${child.ageLabel}` : '우리 집 맞춤 안내'}</h2>
        {!editing && !empty && <button type="button" className="text-link today-edit" onClick={startEditing}><Pencil size={14} aria-hidden="true" /> 수정</button>}
      </div>

      {editing || empty ? (
        <form className="today-form" onSubmit={submit}>
          {empty && !editing && <p className="answer-note">아이 생일과 사는 곳을 알려주시면 지금 시기의 발달 안내와 우리 지역 센터를 먼저 보여드려요.</p>}
          <div className="today-fields">
            <label>아이 애칭 <input value={draft.nickname} maxLength={12} placeholder="예: 콩이" autoComplete="off" onChange={(event) => setDraft({ ...draft, nickname: event.target.value })} onFocus={() => { if (!editing) startEditing(); }} /></label>
            <label>아이 생일 <input type="date" value={draft.birthday} max={dateKey()} onChange={(event) => setDraft({ ...draft, birthday: event.target.value })} onFocus={() => { if (!editing) startEditing(); }} /></label>
            <label>시·도
              <select aria-label="시·도" value={draft.province} onFocus={() => { if (!editing) startEditing(); }} onChange={(event) => setDraft({ ...draft, province: event.target.value, district: districtsIn(event.target.value).includes(wholeCity) ? wholeCity : '' })}>
                <option value="">선택 안 함</option>
                {provinces.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label>시·군·구
              <select aria-label="시·군·구" value={draft.district} disabled={!draft.province} onChange={(event) => setDraft({ ...draft, district: event.target.value })}>
                <option value="">{draft.province ? '선택' : '시·도 먼저'}</option>
                {districtsIn(draft.province).map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
          </div>
          <div className="today-actions">
            <button type="submit" className="button primary" disabled={!draft.birthday && !draft.district}>저장</button>
            {editing && !empty && <button type="button" className="button" onClick={() => setEditing(false)}>취소</button>}
            <small>이 기기에만 저장돼요. 서버로 보내지 않아요.</small>
          </div>
        </form>
      ) : (
        <div className="today-body">
          {together !== undefined && together > 0 && <p className="today-together">함께한 지 <strong>{together}일</strong>째예요.</p>}
          {child && guide && (
            <Link className="today-card" href={`/care?age=${child.age}&stage=${guide.id}#${child.age}-stage-detail`}>
              <span className="row-icon support"><Sprout size={20} aria-hidden="true" /></span>
              <span><small>{guide.label} · 지금 시기 발달</small><strong>{guide.title}</strong><span className="today-tip">{guide.activity[0]}</span></span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          )}
          {child && !guide && (
            <Link className="today-card" href={`/care?age=${child.age}`}>
              <span className="row-icon support"><Sprout size={20} aria-hidden="true" /></span>
              <span><small>{ages.find(({ id }) => id === child.age)?.label} · 상황별 돌봄</small><strong>이 나이에 자주 겪는 상황을 모았어요</strong></span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          )}
          {!child && <button type="button" className="today-card today-add" onClick={startEditing}><span className="row-icon support"><Sprout size={20} aria-hidden="true" /></span><span><strong>아이 생일을 알려주세요</strong><small>지금 시기의 발달 안내를 보여드려요</small></span></button>}

          {region ? (
            <div className="today-region">
              <p className="today-region-name"><MapPin size={16} aria-hidden="true" /> {regionLabel(region)}</p>
              {centers.map(({ name, phone }) => (
                <a key={name} className="info-link" href={`tel:${phone.replace(/-/gu, '')}`}><Phone size={18} aria-hidden="true" /><span><strong>{phone}</strong><small>{name}</small></span></a>
              ))}
              {!centers.length && <a className="info-link" href={supportTel}><Phone size={18} aria-hidden="true" /><span><strong>{supportPhone}</strong><small>가정위탁 상담 대표전화</small></span></a>}
              <Link className="text-link" href={regionalSupportHref(region)}>우리 지역 지원사업 보기 <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>
          ) : <button type="button" className="today-card today-add" onClick={startEditing}><span className="row-icon apply"><MapPin size={20} aria-hidden="true" /></span><span><strong>사는 곳을 알려주세요</strong><small>우리 지역 센터와 지원사업을 보여드려요</small></span></button>}
        </div>
      )}
    </section>
  );
}
