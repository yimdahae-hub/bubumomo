import type { Metadata } from 'next';
import { PageIcon } from '@/components/page-icon';
import Link from 'next/link';
import { ExternalLink, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { AskForm } from '@/components/ask-form';
import { RegionalSupportForm } from '@/components/regional-support-form';
import { RegionalSupportResults } from '@/components/regional-support-results';
import { finderExamples, finderName, officialGuide, supportPhone, supportTel } from '@/lib/content';
import { loadRegionalSupport } from '@/lib/regional-welfare';
import { getRegion, provinces, regionalSupportHref } from '@/lib/regions';

export const metadata: Metadata = { title: finderName };

type FinderQuery = { example?: string | string[]; view?: string | string[]; province?: string | string[]; district?: string | string[] };

export default async function AskPage({ searchParams }: { searchParams: Promise<FinderQuery> }) {
  const { example, view, province, district } = await searchParams;
  const initialQuestion = finderExamples.find(({ id }) => id === example)?.question || '';
  const regionalView = view === 'region';
  const initialProvince = typeof province === 'string' && provinces.includes(province) ? province : '';
  const region = regionalView && typeof district === 'string' ? getRegion(initialProvince, district) : undefined;
  const support = region ? await loadRegionalSupport(region) : undefined;

  return (
    <div className="container inner-page">
      <header className="page-heading">
        <h1><PageIcon page="ask" />{finderName}</h1>
        <p>평소 쓰는 말로 공식 정책과 육아길잡이를 찾거나, 우리 지역의 위탁가정 지원을 확인해 보세요.</p>
      </header>
      <div className="page-grid">
        <div className="page-primary">
          <nav className="finder-switch" aria-label="찾는 방법">
            <Link href="/ask" aria-current={!regionalView ? 'page' : undefined}><MessageCircle size={18} aria-hidden="true" /> 질문으로 찾기</Link>
            <Link href="/ask?view=region" aria-current={regionalView ? 'page' : undefined}><MapPin size={18} aria-hidden="true" /> 지역별 지원 찾기</Link>
          </nav>
          {regionalView ? (
            <>
              <RegionalSupportForm key={`${initialProvince}/${region?.district ?? ''}`} initialProvince={initialProvince} initialDistrict={region?.district ?? ''} />
              {region && support ? <RegionalSupportResults region={region} support={support} /> : (
                <p className="answer-note regional-example">
                  <Link className="text-link" href={regionalSupportHref({ province: '부산광역시', district: '남구' })} prefetch={false}>부산광역시 남구 예시 보기</Link>
                </p>
              )}
            </>
          ) : <AskForm key={initialQuestion} initialQuestion={initialQuestion} />}
        </div>
        <aside className="side-stack" aria-label="찾기에 참고할 안내">
          <section className="side-panel">
            <span className="icon-box"><ShieldCheck size={23} aria-hidden="true" /></span>
            <h2>찾을 수 있는 자료</h2>
            <p>{regionalView
              ? '위탁가정에 해당하는 지원은 관할 지역과 대상 조건에 따라 달라요. 어떤 지역을 선택해야 할지 헷갈리면 담당 가정위탁지원센터에 문의해 보세요.'
              : '지원과 서류 질문에는 공식 출처를, 돌봄 질문에는 아이 나이와 상황에 맞는 카드 링크를 보여드려요.'}</p>
            <Link href="/about#service" className="text-link">서비스 및 자료 안내</Link>
          </section>
          <section className="side-panel side-contact">
            <h2><Phone size={18} aria-hidden="true" /> 가정위탁 상담</h2>
            <a className="side-number" href={supportTel}>{supportPhone}</a>
            <a className="text-link" href={officialGuide} target="_blank" rel="noreferrer">지역 센터 연락처 <ExternalLink size={14} aria-hidden="true" /></a>
          </section>
        </aside>
      </div>
    </div>
  );
}
