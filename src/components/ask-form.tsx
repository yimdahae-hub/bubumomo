'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, ExternalLink, LoaderCircle, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { finderExamples, officialGuide, type FinderAnswer } from '@/lib/content';
import { CareSearchResults } from './care-search-results';
import { PolicyAnswer } from './policy-answer';
import { useQuestionDraft } from './question-draft';

export function AskForm({ initialQuestion }: { initialQuestion: string }) {
  const { draft, setDraft } = useQuestionDraft();
  const [question, setQuestion] = useState(initialQuestion || draft);
  const [answer, setAnswer] = useState<FinderAnswer>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const submitted = useRef(false);

  useEffect(() => { if (draft) setDraft(''); }, [draft, setDraft]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitted.current || question.trim().length < 3) return;
    submitted.current = true;
    setBusy(true);
    setAnswer(undefined);
    setError('');

    try {
      const response = await fetch('/api/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question }),
        signal: AbortSignal.timeout(24000),
      });
      if (response.status === 429) throw new Error('질문이 잠시 많아요. 1분 뒤 다시 시도해 주세요.');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '답변을 불러오지 못했어요.');
      setAnswer(data as FinderAnswer);
    } catch (failure) {
      setError(failure instanceof Error && /[가-힣]/u.test(failure.message) ? failure.message : '자료를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      submitted.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <form className="form-panel" onSubmit={submit} aria-busy={busy}>
        <div className="form-heading"><span className="icon-box"><MessageCircle size={23} aria-hidden="true" /></span><h2>질문 작성</h2></div>
        <p className="example-label"><Sparkles size={16} aria-hidden="true" /> 예시 질문</p>
        <div className="question-links">
          {finderExamples.map((example) => <button type="button" className="chip" key={example.id} disabled={busy} onClick={() => {
            setQuestion(example.question);
            input.current?.focus();
          }}>{example.title}</button>)}
        </div>
        <div className="label-row"><label htmlFor="policy-question">무엇이 궁금하세요?</label><span>{question.length}/240</span></div>
        <textarea id="policy-question" ref={input} name="question" value={question} maxLength={240} minLength={3} required disabled={busy} rows={4} placeholder="예: 위탁아동 통장 서류가 궁금해요. / 초1 아이가 급식 시간을 힘들어해요." onChange={(event) => setQuestion(event.target.value)} aria-describedby="question-privacy" />
        <p className="privacy" id="question-privacy"><ShieldCheck size={18} /> 이름, 생년월일, 연락처, 보호 사유는 입력하지 마세요. AI 연결 시 질문은 외부 AI로 전달돼요. 앱에는 질문과 답변을 기록하지 않아요.</p>
        <button type="submit" className="button primary" disabled={busy || question.trim().length < 3}>
          {busy ? <LoaderCircle className="spinning" size={19} /> : <MessageCircle size={19} />}{busy ? '관련 자료를 찾고 있어요' : '자료 찾기'}
        </button>
        <span className="sr-only" role="status">{busy ? '관련 자료를 찾고 있어요.' : ''}</span>
      </form>

      {error && <div className="callout" role="alert"><AlertCircle size={21} /><div><p>{error}</p><a href={officialGuide} target="_blank" rel="noreferrer">공식 기관 안내 열기 <ExternalLink size={15} /></a></div></div>}

      {answer && ('kind' in answer ? <CareSearchResults answer={answer} /> : <PolicyAnswer answer={answer} />)}
    </>
  );
}
