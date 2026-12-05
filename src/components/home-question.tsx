'use client';

import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';
import { useQuestionDraft } from './question-draft';

export function HomeQuestion() {
  const inputId = useId();
  const router = useRouter();
  const { setDraft } = useQuestionDraft();
  const [question, setQuestion] = useState('');

  function openQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDraft(question.trim());
    router.push('/ask');
  }

  return (
    <form className="home-question" onSubmit={openQuestion}>
      <label htmlFor={inputId} className="sr-only">정책·돌봄 질문 입력</label>
      <Search className="home-search-icon" size={22} aria-hidden="true" />
      <input id={inputId} value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={240} placeholder="예: 위탁가정 지원금, 초1 급식" autoComplete="off" />
      <button type="submit">질문 작성</button>
    </form>
  );
}
