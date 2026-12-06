'use client';

import { Mic, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';
import { useVoice } from '@/lib/voice';
import { useQuestionDraft } from './question-draft';

export function HomeQuestion() {
  const inputId = useId();
  const router = useRouter();
  const { setDraft } = useQuestionDraft();
  const [question, setQuestion] = useState('');

  // A spoken question goes straight to the question page, where it can be checked before sending.
  const { canListen, listening, listen } = useVoice((text) => { setDraft(text.slice(0, 240)); router.push('/ask'); });

  function openQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDraft(question.trim());
    router.push('/ask');
  }

  return (
    <form className="home-question" onSubmit={openQuestion}>
      <label htmlFor={inputId} className="sr-only">정책·돌봄 질문 입력</label>
      <Search className="home-search-icon" size={22} aria-hidden="true" />
      <input id={inputId} value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={240} placeholder="예: 위탁 아동 여권은 어떻게 신청하나요?" autoComplete="off" />
      {canListen && <button type="button" className={`home-voice${listening ? ' listening' : ''}`} onClick={listen} aria-pressed={listening} aria-label={listening ? '듣는 중. 누르면 멈춰요' : '말로 묻기'}><Mic size={19} aria-hidden="true" /></button>}
      <button type="submit">질문 작성</button>
      {listening && <p className="home-listening" role="status">듣고 있어요. 말씀이 끝나면 자동으로 넘어가요. 마이크를 다시 누르면 멈춰요.</p>}
    </form>
  );
}
