'use client';

import { useState } from 'react';
import { MapPin, Phone } from 'lucide-react';
import { fosterCenterGroups } from '@/data/foster-centers';
import { useHousehold } from '@/lib/household';

const short = (province: string) => province === '전남광주통합특별시' ? '광주·전남' : province.replace(/특별자치도|특별시|광역시|특별자치시/u, '').replace(/^(충청|전라|경상)(.)도$/u, (_, a: string, b: string) => `${a[0]}${b}`).replace(/도$/u, '');

/** Every regional centre with a call button and a map link. The carer's saved region is shown first. */
export function CenterList() {
  const { region } = useHousehold();
  const [picked, setPicked] = useState<string>();
  const selected = picked ?? (region && fosterCenterGroups.some(({ province }) => province === region.province) ? region.province : '');
  const groups = selected ? fosterCenterGroups.filter(({ province }) => province === selected) : fosterCenterGroups;

  return (
    <>
      <div className="center-filter" role="group" aria-label="지역 고르기">
        <button type="button" className={`chip${selected ? '' : ' active'}`} aria-pressed={!selected} onClick={() => setPicked('')}>전체</button>
        {fosterCenterGroups.map(({ province }) => <button type="button" key={province} className={`chip${selected === province ? ' active' : ''}`} aria-pressed={selected === province} onClick={() => setPicked(province)}>{short(province)}</button>)}
      </div>
      {selected && region?.province === selected && picked === undefined && <p className="center-mine">저장해 두신 지역의 센터를 먼저 보여드려요.</p>}
      <ul className="center-list">
        {groups.flatMap(({ province, list }) => list.map((center) => (
          <li key={center.name} className="dashboard-panel center-card">
            <span className="center-region">{short(province)}</span>
            <h2>{center.name}</h2>
            <p className="center-address"><MapPin size={17} aria-hidden="true" /> {center.address}</p>
            <div className="center-actions">
              <a className="button primary" href={`tel:${center.phone}`}><Phone size={18} aria-hidden="true" /> {center.phone}</a>
              <a className="button outline" href={`https://map.naver.com/p/search/${encodeURIComponent(center.address)}`} target="_blank" rel="noreferrer">지도에서 보기<span className="sr-only"> (새 창)</span></a>
            </div>
          </li>
        )))}
      </ul>
    </>
  );
}
