'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ChevronRight, HeartHandshake, Hourglass, Search } from 'lucide-react';
import { HomeToday } from './home-today';
import { useQuestionDraft } from './question-draft';

const key = 'bubumomo-stage';
const stages = {
  curious: {
    icon: Search, ask: '가정위탁에 관심이 있으신가요?', name: '가정위탁을 알아보는 중',
    lead: '가정위탁이 어떤 제도인지, 누가 어떻게 신청하는지부터 살펴보세요.',
    questions: ['가정위탁은 입양과 어떻게 다른가요?', '위탁부모가 되려면 어떤 조건이 필요한가요?', '가정위탁은 어디에 신청하나요?'],
    link: { href: '/about', label: '가정위탁 제도 한눈에 보기' },
  },
  waiting: {
    icon: Hourglass, ask: '위탁 아동을 기다리고 계신가요?', name: '아이를 기다리는 중',
    lead: '아이가 오기 전에 준비할 것과 처음 만났을 때 도울 방법을 미리 살펴보세요.',
    questions: ['아이가 오기 전에 무엇을 준비해야 하나요?', '아이가 처음 왔을 때 적응을 어떻게 도울 수 있나요?', '위탁아동 통장은 어떻게 만드나요?', '위탁가정이 받을 수 있는 지원은 무엇인가요?'],
    link: { href: '/care', label: '연령별 육아길잡이 미리 보기' },
  },
  caring: {
    icon: HeartHandshake, ask: '위탁 아동과 같이 지내고 계신가요?', name: '아이와 함께 지내는 중',
    lead: '아이 정보를 저장하면 지금 시기에 맞는 안내를 먼저 보여드려요.',
    questions: ['양육보조금은 얼마나 받나요?', '우리 지역에서 받을 수 있는 지원이 있나요?'],
    link: { href: '/journal', label: '오늘의 기록 남기기' },
  },
} as const;
type Stage = keyof typeof stages;
const order: Stage[] = ['caring', 'waiting', 'curious'];

/** Carers come at three points of the same road. The home asks once and then puts what that point needs first. */
export function HomeStage() {
  const router = useRouter();
  const { setDraft } = useQuestionDraft();
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState<Stage>();

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(key); } catch { /* storage unavailable */ }
    Promise.resolve().then(() => { setStage(order.find((name) => name === saved)); setReady(true); });
  }, []);

  function choose(next?: Stage) {
    try { if (next) localStorage.setItem(key, next); else localStorage.removeItem(key); } catch { /* keep for this visit */ }
    setStage(next);
  }

  if (!ready) return null;

  if (!stage) return (
    <section className="dashboard-panel home-stage" aria-labelledby="home-stage-title">
      <h2 id="home-stage-title">어떤 상황이신가요?</h2>
      <p className="home-stage-lead">고르시면 지금 필요한 안내를 먼저 보여드려요. 언제든 바꿀 수 있어요.</p>
      <div className="stage-options">
        {order.map((name) => { const Icon = stages[name].icon; return <button type="button" key={name} onClick={() => choose(name)}><span className="stage-icon"><Icon size={22} aria-hidden="true" /></span><span>{stages[name].ask}</span><ChevronRight size={20} aria-hidden="true" /></button>; })}
      </div>
    </section>
  );

  const current = stages[stage];
  return (
    <>
      <section className="dashboard-panel home-stage" aria-labelledby="home-stage-title">
        <div className="panel-heading"><h2 id="home-stage-title">{current.name}</h2><button type="button" className="text-link" onClick={() => choose()}>상황 바꾸기</button></div>
        <p className="home-stage-lead">{current.lead}</p>
        <ul className="stage-questions">
          {current.questions.map((question) => <li key={question}><button type="button" onClick={() => { setDraft(question); router.push('/ask'); }}><span>{question}</span><ChevronRight size={18} aria-hidden="true" /></button></li>)}
        </ul>
        <Link href={current.link.href} className="button outline stage-link">{current.link.label}</Link>
      </section>
      {stage === 'caring' && <HomeToday />}
    </>
  );
}
