import { ExternalLink, FileText, MapPin } from 'lucide-react';
import { regionalCatalogCheckedOn } from '@/data/regional-foster-support';
import { officialGuide } from '@/lib/content';
import { regionalBokjiroSearch, regionalProgramSource, type RegionalSupport } from '@/lib/regional-welfare';
import { wholeCity, type Region } from '@/lib/regions';

export function RegionalSupportResults({ region, support }: { region: Region; support: RegionalSupport }) {
  const { programs, live } = support;
  const place = region.district === wholeCity ? region.province : `${region.province} ${region.district}`;

  return (
    <section className="results regional-results" id="regional-support" aria-labelledby="regional-results-heading">
      <header className="result-header">
        <h2 id="regional-results-heading">{place} 지원사업</h2>
        <p className="answer-mode"><MapPin size={15} aria-hidden="true" />
          {live ? '지자체 복지서비스 조회 결과' : '복지로에서 확인한 공식 자료'}
        </p>
      </header>
      {!live && <p className="notice">
        <time dateTime={regionalCatalogCheckedOn}>{regionalCatalogCheckedOn.replaceAll('-', '.')}</time> 복지로 공개 목록을 바탕으로 보여드려요. 최신 정보는 공식 원문에서 확인해 주세요.
      </p>}
      {programs.length ? programs.map((program) => (
        <article className="result-card regional-program" key={program.id}>
          <p className="finder-result-label">{program.district ? `${program.district} 사업` : `${program.province} 사업`}</p>
          <h3>{program.title}</h3>
          {program.description && <p>{program.description}</p>}
          {(program.supportType || program.applicationMethod) && <dl className="regional-program-details">
            {program.supportType && <div><dt>지원 방식</dt><dd>{program.supportType}</dd></div>}
            {program.applicationMethod && <div><dt>신청 방법</dt><dd>{program.applicationMethod}</dd></div>}
          </dl>}
          <footer>
            {program.department && <span>{program.department}</span>}
            {program.updatedOn && <span>복지로 수정일 <time dateTime={program.updatedOn}>{program.updatedOn.replaceAll('-', '.')}</time></span>}
          </footer>
          <a className="button outline policy-original-link" href={regionalProgramSource(program.id)} target="_blank" rel="noreferrer" aria-label={`${program.title} 복지로 공식 원문 (새 창)`}>
            <FileText size={16} aria-hidden="true" /> 복지로 공식 원문 <ExternalLink size={14} aria-hidden="true" />
          </a>
        </article>
      )) : (
        <div className="result-card">
          <h3>{live ? '검색에 해당하는 사업을 찾지 못했어요' : '앱에서 확인한 지역 사업이 아직 없어요'}</h3>
          <p className="answer-note">복지로에서 ‘가정위탁’을 검색하거나 지역 센터에 문의해 다른 지원이 있는지 확인해 보세요.</p>
        </div>
      )}
      {programs.length > 0 && <p className="answer-note">지원 대상과 신청 방법은 복지로 원문 또는 지역 센터에서 확인해 주세요.</p>}
      <div className="inline-actions regional-more">
        <a href={regionalBokjiroSearch(region)} target="_blank" rel="noreferrer">복지로에서 더 찾아보기 <ExternalLink size={14} aria-hidden="true" /></a>
        <a href={officialGuide} target="_blank" rel="noreferrer">지역 센터 연락처 <ExternalLink size={14} aria-hidden="true" /></a>
      </div>
    </section>
  );
}
