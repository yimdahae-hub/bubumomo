'use client';

import { useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { districtsIn, provinces, wholeCity } from '@/lib/regions';

export function RegionalSupportForm({ initialProvince, initialDistrict }: {
  initialProvince: string;
  initialDistrict: string;
}) {
  const [province, setProvince] = useState(initialProvince);
  const [district, setDistrict] = useState(initialDistrict);

  return (
    <form className="form-panel" action="/ask#regional-support" method="get" aria-labelledby="regional-search-heading">
      <div className="form-heading regional-form-heading">
        <span className="icon-box"><MapPin size={22} aria-hidden="true" /></span>
        <h2 id="regional-search-heading">지역별 위탁가정 지원</h2>
      </div>
      <p className="answer-note">시·도와 시·군·구를 선택하면 해당 지역의 지원사업과 공식 원문을 볼 수 있어요.</p>
      <input type="hidden" name="view" value="region" />
      <div className="regional-fields">
        <div className="regional-field">
          <label htmlFor="regional-province">시·도</label>
          <select id="regional-province" name="province" value={province} required onChange={(event) => {
            const nextProvince = event.target.value;
            setProvince(nextProvince);
            setDistrict(districtsIn(nextProvince).includes(wholeCity) ? wholeCity : '');
          }}>
            <option value="">시·도 선택</option>
            {provinces.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
        <div className="regional-field">
          <label htmlFor="regional-district">시·군·구</label>
          <select id="regional-district" name="district" value={district} required disabled={!province} onChange={(event) => setDistrict(event.target.value)}>
            <option value="">{province ? '시·군·구 선택' : '시·도를 먼저 선택해 주세요'}</option>
            {districtsIn(province).map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
      </div>
      <button type="submit" className="button primary" disabled={!district}>
        <Search size={17} aria-hidden="true" /> 지원사업 찾기
      </button>
    </form>
  );
}
