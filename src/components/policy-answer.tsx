import { useEffect, useRef, useState } from 'react';
import { BookOpenCheck, Check, ChevronDown, Clipboard, ExternalLink, Landmark } from 'lucide-react';
import { bokjiro, officialGuide, type Answer } from '@/lib/content';

export function PolicyAnswer({ answer }: { answer: Answer }) {
  const result = useRef<HTMLElement>(null);
  const [copy, setCopy] = useState<'idle' | 'done' | 'error'>('idle');
  const welfareItems = answer.welfareItems ?? [];
  const firstSource = answer.claims[0]?.source;

  useEffect(() => { result.current?.focus(); }, [answer]);

  async function copyInquiry() {
    try {
      await navigator.clipboard.writeText(answer.inquiry);
      setCopy('done');
    } catch {
      setCopy('error');
    }
  }

  return (
    <section className="results" ref={result} tabIndex={-1} aria-labelledby="answer-heading">
      <div className="result-header">
        <h2 id="answer-heading">질문 결과</h2>
        <span className="answer-mode"><BookOpenCheck size={17} aria-hidden="true" /> {answer.mode === 'ai' ? '공식 자료 기반 AI 안내' : '공식 자료 안내'}</span>
      </div>

      <article className="result-card">
        <h3>확인된 내용</h3>
        {answer.claims.length ? answer.claims.map(({ text, source }, index) => (
          <p className="claim" key={source.id}>
            {text} <sup className="answer-source-marker"><span className="sr-only">공식 출처 </span>[{index + 1}]</sup>
          </p>
        )) : <p>검토한 자료에서 확인된 내용이 없어요.</p>}
        {answer.status === 'insufficient' && answer.claims.length > 0 && <p className="answer-note">검토한 자료만으로는 질문하신 내용을 모두 확인하기 어려워요.</p>}
        {firstSource && <a className="card-source policy-original-link" href={firstSource.url} target="_blank" rel="noreferrer">공식 원문 보기 <ExternalLink size={15} aria-hidden="true" /><span className="sr-only"> ({firstSource.title}, 새 창)</span></a>}
        {answer.warning && <p className="notice">{answer.warning}</p>}
      </article>

      <article className="result-card">
        <h3>내가 확인할 점</h3>
        {answer.checks.length > 0
          ? <ul>{answer.checks.map((check, index) => <li key={index}>{check}</li>)}</ul>
          : <p>내 상황에 적용되는 기준과 다음 절차를 담당 기관에 확인해 보세요.</p>}
      </article>

      <article className="result-card inquiry-card">
        <h3>기관에 물어볼 문장</h3>
        <p>{answer.inquiry}</p>
        <div className="inline-actions">
          <button type="button" className="button outline" onClick={copyInquiry}>
            {copy === 'done' ? <Check size={18} aria-hidden="true" /> : <Clipboard size={18} aria-hidden="true" />}
            {copy === 'done' ? '복사했어요' : '문의 문장 복사'}
          </button>
          <a href={officialGuide} target="_blank" rel="noreferrer">공식 기관 안내 <ExternalLink size={16} aria-hidden="true" /><span className="sr-only"> (새 창)</span></a>
        </div>
        <span className={copy === 'error' ? 'copy-error' : 'sr-only'} role="status">{copy === 'done' ? '문의 문장을 복사했어요.' : copy === 'error' ? '복사 기능을 사용할 수 없어요. 위 문장을 선택해 복사해 주세요.' : ''}</span>
      </article>

      {(welfareItems.length > 0 || answer.welfareUnavailable) && (
        <details className="answer-reference">
          <summary><Landmark size={19} aria-hidden="true" /> 복지로 사업 <ChevronDown size={19} className="answer-chevron" aria-hidden="true" /></summary>
          <div className="answer-reference-content">
            {welfareItems.length > 0 && (
              <>
                <p className="answer-note">지원 대상과 신청 방법은 복지로의 사업 상세에서 확인해 주세요.</p>
                <ul className="answer-reference-list">
                  {welfareItems.map(({ id, title, description, url }) => (
                    <li className="claim" key={id}>
                      <a className="card-source" href={url} target="_blank" rel="noreferrer">{title} <ExternalLink size={15} aria-hidden="true" /><span className="sr-only"> (복지로 상세, 새 창)</span></a>
                      {description && <p>{description}</p>}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {answer.welfareUnavailable && <div className="callout"><div><p>복지로 목록을 잠시 불러오지 못했어요.</p><a href={bokjiro} target="_blank" rel="noreferrer">복지로에서 직접 찾아보기 <ExternalLink size={15} aria-hidden="true" /><span className="sr-only"> (새 창)</span></a></div></div>}
          </div>
        </details>
      )}

      {answer.claims.length > 0 && (
        <details className="answer-reference">
          <summary><BookOpenCheck size={19} aria-hidden="true" /> 공식 출처 <ChevronDown size={19} className="answer-chevron" aria-hidden="true" /></summary>
          <div className="answer-reference-content">
            <ol className="answer-reference-list">
              {answer.claims.map(({ source }, index) => (
                <li className="claim" key={source.id}>
                  <a className="card-source" href={source.url} target="_blank" rel="noreferrer">[{index + 1}] {source.agency} · {source.title} <ExternalLink size={15} aria-hidden="true" /><span className="sr-only"> (새 창)</span></a>
                  <p>{source.section}</p>
                  <p className="answer-note">{source.region} · 자료 확인 {source.checkedOn}{source.effectiveOn ? ` · 시행 ${source.effectiveOn}` : ''}</p>
                </li>
              ))}
            </ol>
          </div>
        </details>
      )}
    </section>
  );
}
