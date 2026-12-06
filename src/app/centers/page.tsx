import type { Metadata } from 'next';
import { PageIcon } from '@/components/page-icon';
import { Phone } from 'lucide-react';
import { CenterList } from '@/components/center-list';
import { fosterCentersCheckedSource } from '@/data/foster-centers';
import { supportPhone, supportTel } from '@/lib/content';

export const metadata: Metadata = { title: '지역 가정위탁지원센터 찾기' };

export default function Centers() {
  return (
    <div className="container centers">
      <header className="page-heading">
        <div><h1><PageIcon page="centers" />지역 센터 찾기</h1><p>가정위탁 신청과 상담, 양육 중 어려움은 우리 지역 가정위탁지원센터에서 도와드려요.</p></div>
      </header>
      <a href={supportTel} className="center-hotline"><Phone size={22} aria-hidden="true" /><span><strong>전국 대표전화 {supportPhone}</strong><small>어느 센터인지 모르겠다면 여기로 전화하세요.</small></span></a>
      <CenterList />
      <p className="center-source">출처: {fosterCentersCheckedSource}. 세종은 별도 센터가 목록에 없어 대표전화로 안내합니다. 주소와 전화번호는 바뀔 수 있으니 방문 전에 전화로 확인해 주세요.</p>
    </div>
  );
}
