import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import type { CareFinderAnswer } from '@/lib/content';

export function CareSearchResults({ answer }: { answer: CareFinderAnswer }) {
  const result = useRef<HTMLElement>(null);
  useEffect(() => { result.current?.focus(); }, [answer]);

  return (
    <section className="results" ref={result} tabIndex={-1} aria-labelledby="care-results-heading">
      <div className="result-header"><h2 id="care-results-heading">찾은 육아길잡이</h2>{answer.mode === 'ai' && <span className="answer-mode"><BookOpen size={17} aria-hidden="true" /> AI가 고른 육아길잡이</span>}</div>
      {answer.needsAge && <p className="answer-note">질문에 아이의 나이를 함께 적으면 관련 내용을 더 좁혀볼 수 있어요.</p>}
      {answer.matches.map(({ href, title, label, summary }) => (
        <article className="result-card finder-result" key={href}>
          <p className="finder-result-label"><BookOpen size={16} aria-hidden="true" /> {label}</p>
          <h3>{title}</h3>
          <p>{summary}</p>
          <Link className="button outline" href={href}>육아길잡이에서 보기 <ArrowRight size={16} aria-hidden="true" /><span className="sr-only"> ({title})</span></Link>
        </article>
      ))}
      {answer.browse && (
        <div className="result-card finder-result">
          <p>연령별 돌봄에서 아이의 상황에 맞는 내용을 살펴보세요.</p>
          <Link className="button outline" href={answer.browse.href}>{answer.browse.label} <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      )}
    </section>
  );
}
