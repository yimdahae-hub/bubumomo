'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, ExternalLink, LoaderCircle, MessageCircle, Mic, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import { ageInWords, monthsSince } from '@/lib/child-stage';
import { finderExamples, officialGuide, type FinderAnswer } from '@/lib/content';
import { useHousehold } from '@/lib/household';
import { regionLabel } from '@/lib/regions';
import { CareSearchResults } from './care-search-results';
import { PolicyAnswer } from './policy-answer';
import { useQuestionDraft } from './question-draft';

export function AskForm({ initialQuestion }: { initialQuestion: string }) {
  const { draft, setDraft } = useQuestionDraft();
  const [question, setQuestion] = useState(initialQuestion || draft);
  const [turns, setTurns] = useState<{ id: number; question: string; answer: FinderAnswer }[]>([]);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const submitted = useRef(false);
  const { profile, region } = useHousehold();
  const [personal, setPersonal] = useState(true);
  const months = profile.birthday ? monthsSince(profile.birthday) : undefined;
  const householdLabel = [region && regionLabel(region), months !== undefined && ageInWords(months)].filter(Boolean).join(' · ');

  useEffect(() => { if (draft) setDraft(''); }, [draft, setDraft]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitted.current || question.trim().length < 3) return;
    submitted.current = true;
    const asked = question.trim();
    // Earlier turns go along so a follow-up like "그럼 서류는요?" is understood in context.
    const history = turns.slice(-3).map(({ question: earlier, answer }) => ({
      question: earlier,
      reply: 'kind' in answer ? answer.matches.map(({ title }) => title).join(', ') : answer.reply || answer.claims[0]?.text || '',
    }));
    setBusy(true);
    setPending(asked);
    setError('');

    try {
      const response = await fetch('/api/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: asked, history, ...(personal && householdLabel ? { household: { province: region?.province, district: region?.district, months } } : {}) }),
        signal: AbortSignal.timeout(45000),
      });
      if (response.status === 429) throw new Error('질문이 잠시 많아요. 1분 뒤 다시 시도해 주세요.');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '답변을 불러오지 못했어요.');
      setTurns((current) => [...current, { id: Date.now(), question: asked, answer: data as FinderAnswer }]);
      setQuestion('');
    } catch (failure) {
      setError(failure instanceof Error && /[가-힣]/u.test(failure.message) ? failure.message : '자료를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      submitted.current = false;
      setBusy(false);
      setPending('');
    }
  }

  // Speaking is easier than typing for many carers. Offered only where the browser can turn speech into text.
  const [canListen, setCanListen] = useState(false);
  const [listening, setListening] = useState(false);
  useEffect(() => { Promise.resolve().then(() => setCanListen('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)); }, []);

  function listen() {
    type Recognition = { lang: string; interimResults: boolean; onresult: (event: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; onerror: () => void; start: () => void };
    const source = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Recognizer = source.SpeechRecognition ?? source.webkitSpeechRecognition;
    if (!Recognizer || listening) return;
    const recognition = new Recognizer();
    recognition.lang = 'ko-KR';
    recognition.interimResults = false;
    recognition.onresult = (event) => setQuestion((current) => `${current} ${event.results[0][0].transcript}`.trim().slice(0, 240));
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    setListening(true);
    recognition.start();
  }

  const started = turns.length > 0;

  return (
    <>
      {started && (
        <div className="chat-thread" aria-label="대화">
          {turns.map(({ id, question: asked, answer }, index) => (
            <div className="chat-turn" key={id}>
              <p className="chat-question"><span className="sr-only">내 질문: </span>{asked}</p>
              {'kind' in answer ? <CareSearchResults answer={answer} /> : <PolicyAnswer answer={answer} latest={index === turns.length - 1} />}
            </div>
          ))}
        </div>
      )}
      {pending && <div className="chat-turn"><p className="chat-question">{pending}</p><p className="chat-pending" role="status"><LoaderCircle className="spinning" size={18} aria-hidden="true" /> 관련 자료를 찾고 있어요</p></div>}

      {error && <div className="callout" role="alert"><AlertCircle size={21} /><div><p>{error}</p><a href={officialGuide} target="_blank" rel="noreferrer">공식 기관 안내 열기 <ExternalLink size={15} /></a></div></div>}

      <form className="form-panel" onSubmit={submit} aria-busy={busy}>
        <div className="form-heading">
          <span className="icon-box"><MessageCircle size={23} aria-hidden="true" /></span><h2>{started ? '이어서 물어보기' : '질문 작성'}</h2>
          {started && <button type="button" className="text-link chat-reset" disabled={busy} onClick={() => { setTurns([]); setQuestion(''); setError(''); }}><RotateCcw size={15} aria-hidden="true" /> 새 대화</button>}
        </div>
        <div className="label-row"><label htmlFor="policy-question">{started ? '더 궁금한 점이 있나요?' : '무엇이 궁금하세요?'}</label><span>{question.length}/240</span></div>
        <div className="question-box"><textarea id="policy-question" ref={input} name="question" value={question} maxLength={240} minLength={3} required disabled={busy} rows={started ? 2 : 4} placeholder={started ? '예: 그럼 신청할 때 필요한 서류는요?' : '예: 위탁아동 통장 서류가 궁금해요. / 초1 아이가 급식 시간을 힘들어해요.'} onChange={(event) => setQuestion(event.target.value)} aria-describedby="question-privacy" />
          {canListen && <button type="button" className={`voice-button${listening ? ' listening' : ''}`} disabled={busy} onClick={listen} aria-pressed={listening}><Mic size={18} aria-hidden="true" /> {listening ? '듣고 있어요' : '말로 묻기'}</button>}
        </div>
        {!started && <>
          <p className="example-label"><Sparkles size={16} aria-hidden="true" /> 이렇게 물어볼 수 있어요</p>
          <div className="question-links">
            {finderExamples.map((example) => <button type="button" className="chip" key={example.id} disabled={busy} onClick={() => {
              setQuestion(example.question);
              input.current?.focus();
            }}>{example.title}</button>)}
          </div>
        </>}
        {householdLabel && <label className="household-toggle"><input type="checkbox" checked={personal} disabled={busy} onChange={(event) => setPersonal(event.target.checked)} /> <span>우리 집 정보로 답하기 <strong>{householdLabel}</strong><small>지역과 아이 나이만 함께 보내요. 이름과 생일은 보내지 않아요.</small></span></label>}
        <p className="privacy" id="question-privacy"><ShieldCheck size={18} /> 이름, 생일, 연락처, 보호 사유는 적지 마세요. 질문은 답을 만들기 위해 외부 AI로 전달되고, 앱에는 저장하지 않아요.</p>
        <button type="submit" className="button primary" disabled={busy || question.trim().length < 3}>
          {busy ? <LoaderCircle className="spinning" size={19} /> : <MessageCircle size={19} />}{busy ? '관련 자료를 찾고 있어요' : started ? '물어보기' : '자료 찾기'}
        </button>
      </form>
    </>
  );
}
