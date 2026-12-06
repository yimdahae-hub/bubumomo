import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, BookOpen, BookOpenCheck, Check, ChevronDown, Clipboard, ExternalLink, FileText, Landmark, MapPin, MessageCircleHeart, Search, Sparkles, Volume2 } from 'lucide-react';
import { bokjiro, officialGuide, type Answer } from '@/lib/content';
import { manualSource } from '@/lib/manual-source';

/** One sentence per line reads more easily than a block, especially at large text sizes. */
const sentences = (text: string) => text.split(/(?<=[.?!])\s+(?=[^\s])/u).filter(Boolean);

const kindLabels = { policy: '제도 자료', care: '육아 카드', stage: '발달 안내', manual: '매뉴얼 원문', guide: '육아·발달 자료' };

export function PolicyAnswer({ answer, latest = true }: { answer: Answer; latest?: boolean }) {
  const heading = useId();
  const result = useRef<HTMLElement>(null);
  const [copy, setCopy] = useState<'idle' | 'done' | 'error'>('idle');
  const welfareItems = answer.welfareItems ?? [];
  const [canSpeak, setCanSpeak] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => { Promise.resolve().then(() => setCanSpeak('speechSynthesis' in window)); return () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }; }, []);

  function readAloud() {
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const voice = new SpeechSynthesisUtterance(answer.reply);
    voice.lang = 'ko-KR';
    voice.rate = 0.95;
    voice.onend = () => setSpeaking(false);
    voice.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(voice);
    setSpeaking(true);
  }
  const firstSource = answer.claims[0]?.source;

  useEffect(() => { if (latest) result.current?.focus(); }, [answer, latest]);

  async function copyInquiry() {
    try {
      await navigator.clipboard.writeText(answer.inquiry);
      setCopy('done');
    } catch {
      setCopy('error');
    }
  }

  const detail = (
    <>
      <div className="result-header">
        <h2 id={heading}>{answer.reply ? '부부모모의 답변' : '질문 결과'}</h2>
        <span className="answer-mode"><BookOpenCheck size={17} aria-hidden="true" /> {answer.mode === 'ai' ? '공식 자료 기반 AI 안내' : '공식 자료 안내'}</span>
      </div>

      {answer.understood && answer.understood.length > 0 && (
        <div className="understood" aria-label="질문에서 이해한 내용">
          <span className="understood-label"><Sparkles size={15} aria-hidden="true" /> 질문에서 이해한 내용</span>
          <ul>{answer.understood.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      )}

      {(answer.claims.length > 0 || !answer.reply) && <article className="result-card">
        <h3>{answer.reply ? '근거가 된 공식 자료' : '확인된 내용'}</h3>
        {answer.claims.length ? answer.claims.map(({ text, source }, index) => (
          <p className="claim" key={source.id}>
            {text} <sup className="answer-source-marker"><span className="sr-only">공식 출처 </span>[{index + 1}]</sup>
          </p>
        )) : <p>검토한 자료에서 확인된 내용이 없어요.</p>}
        {answer.status === 'insufficient' && answer.claims.length > 0 && <p className="answer-note">검토한 자료만으로는 질문하신 내용을 모두 확인하기 어려워요.</p>}
        {firstSource && <a className="card-source policy-original-link" href={firstSource.url} target="_blank" rel="noreferrer">공식 원문 보기 <ExternalLink size={15} aria-hidden="true" /><span className="sr-only"> ({firstSource.title}, 새 창)</span></a>}
        {answer.warning && <p className="notice">{answer.warning}</p>}
      </article>}

      {answer.regional && (
        <article className="result-card">
          <p className="finder-result-label"><MapPin size={16} aria-hidden="true" /> {answer.regional.live ? '지자체 복지서비스 조회 결과' : '복지로에서 확인한 공식 자료'}</p>
          <h3>{answer.regional.place} 위탁가정 지원사업</h3>
          {answer.regional.programs.length ? (
            <ul className="answer-reference-list regional-inline">
              {answer.regional.programs.map(({ id, title, scope, description, department, href }) => (
                <li className="claim" key={id}>
                  <a className="card-source" href={href} target="_blank" rel="noreferrer"><FileText size={15} aria-hidden="true" /> {title} <ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (복지로 공식 원문, 새 창)</span></a>
                  {description && <p>{description}</p>}
                  <p className="answer-note">{scope}{department ? ` · ${department}` : ''}</p>
                </li>
              ))}
            </ul>
          ) : <p>앱에서 확인한 이 지역 사업이 아직 없어요. 복지로에서 ‘가정위탁’을 검색하거나 지역 센터에 문의해 보세요.</p>}
          <p className="answer-note">{answer.regional.live ? '' : `${answer.regional.checkedOn.replaceAll('-', '.')} 복지로 공개 목록 기준이에요. `}지원 대상과 신청 방법은 공식 원문에서 확인해 주세요.</p>
          <div className="inline-actions">
            <Link href={answer.regional.pageHref}>지역별 지원 화면에서 보기 <ArrowRight size={15} aria-hidden="true" /></Link>
            <a href={answer.regional.moreHref} target="_blank" rel="noreferrer">복지로에서 더 찾아보기 <ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (새 창)</span></a>
          </div>
        </article>
      )}

      {answer.careMatches && answer.careMatches.length > 0 && (
        <article className="result-card">
          <p className="finder-result-label"><BookOpen size={16} aria-hidden="true" /> 함께 보면 좋은 육아길잡이</p>
          <ul className="answer-reference-list regional-inline">
            {answer.careMatches.map(({ href, title, label, summary }) => (
              <li className="claim" key={href}>
                <Link className="card-source" href={href}>{title} <ArrowRight size={15} aria-hidden="true" /></Link>
                <p>{summary}</p>
                <p className="answer-note">{label}</p>
              </li>
            ))}
          </ul>
        </article>
      )}

      {answer.inquiry && <><article className="result-card">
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
      </article></>}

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
      {answer.guides && answer.guides.length > 0 && (
        <article className="result-card">
          <h3><BookOpen size={18} aria-hidden="true" /> 참고한 육아·발달 자료</h3>
          <p className="answer-note">공공기관 육아 자료의 내용을 부부모모가 요약했어요. 아이마다 발달 속도가 다르니, 걱정이 이어지면 영유아건강검진 결과를 확인하고 전문가와 상담해 보세요.</p>
          {answer.guides.map(({ title, pages, text, source }, index) => (
            <details className="excerpt" key={title} open={index === 0}>
              <summary>{title} <span className="excerpt-page">{pages}쪽</span></summary>
              <ul className="guide-points">{sentences(text).map((line, index) => {
                const label = line.match(/^([가-힣 ]{1,16}):\s/u);
                return <li key={index}>{label ? <><strong>{label[1]}</strong> {line.slice(label[0].length)}</> : line}</li>;
              })}</ul>
              <p className="excerpt-source">출처: {source} {pages}쪽</p>
            </details>
          ))}
        </article>
      )}
      {answer.excerpts && answer.excerpts.length > 0 && (
        <article className="result-card">
          <h3><FileText size={18} aria-hidden="true" /> 공식 문서 원문 발췌</h3>
          <p className="answer-note">{manualSource.agency} 「{manualSource.title}」({manualSource.edition})에서 그대로 옮긴 부분이에요. 센터 직원용 문서라 표현이 딱딱할 수 있고, 법령이나 지침이 바뀌면 바뀐 내용이 우선해요.</p>
          {answer.excerpts.map(({ title, page, text }) => (
            <details className="excerpt" key={`${page}-${text.slice(0, 12)}`}>
              <summary>{title} <span className="excerpt-page">{page}쪽</span></summary>
              <p className="excerpt-text">{text}</p>
            </details>
          ))}
        </article>
      )}
      {answer.retrieval && answer.retrieval.length > 0 && (
        <details className="answer-reference">
          <summary><Search size={19} aria-hidden="true" /> AI가 검색한 자료 <ChevronDown size={19} className="answer-chevron" aria-hidden="true" /></summary>
          <div className="answer-reference-content">
            <p className="answer-note">질문과 뜻이 가까운 순서로 찾은 자료예요. 숫자는 질문과의 유사도이며, AI는 이 자료만 보고 답해요.</p>
            <ol className="retrieval-list">
              {answer.retrieval.map(({ title, kind, similarity }, index) => (
                <li key={index}><span className="retrieval-kind">{kindLabels[kind]}</span><span>{title}</span><span className="retrieval-score">{similarity.toFixed(2)}</span></li>
              ))}
            </ol>
          </div>
        </details>
      )}
    </>
  );

  return (
    <section className="results" ref={result} tabIndex={-1} aria-labelledby={heading}>
      {answer.reply && (
        <article className="result-card chat-reply">
          <p className="finder-result-label"><MessageCircleHeart size={16} aria-hidden="true" /> 검토한 자료를 바탕으로 AI가 정리했어요</p>
          <div className="chat-reply-text">{sentences(answer.reply).map((line, index) => <p key={index}>{line}</p>)}</div>
          {canSpeak && <button type="button" className="read-aloud" onClick={readAloud} aria-pressed={speaking}><Volume2 size={17} aria-hidden="true" /> {speaking ? '읽기 멈추기' : '소리 내어 읽기'}</button>}
        </article>
      )}

      {answer.reply ? (
        <details className="answer-more">
          <summary><BookOpenCheck size={18} aria-hidden="true" /> 근거와 관련 자료 보기 <ChevronDown size={18} className="answer-chevron" aria-hidden="true" /></summary>
          <div className="answer-more-content">{detail}</div>
        </details>
      ) : detail}
    </section>
  );
}
