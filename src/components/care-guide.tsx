'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, ExternalLink, FilterX, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { hasDevelopmentGuide } from '@/data/development-guides';
import { schoolCareSources } from '@/data/school-care';
import { ageChoices, ages, inAgeChoice, topics, type CareCard } from '@/lib/content';
import { DevelopmentGuide } from './development-guide';

const ageGuidance: Record<string, { title: string; cardsTitle: string; source: CareCard['source']; items: { title: string; body: string; cardId: string }[] }> = {
  'before-school': {
    title: '초등학교 입학 전, 집에서 해볼 준비',
    cardsTitle: '집에서 연습하기',
    source: schoolCareSources.preparation,
    items: [
      { title: '등교 아침 연습', body: '저녁에 가방과 물병을 두고, 아침에 아이가 챙길 일 하나를 정해요.', cardId: 'school-morning-routine' },
      { title: '화장실과 도움 요청', body: '집에서 선생님 역할을 번갈아 하며 도움이 필요할 때 쓸 말을 골라요.', cardId: 'before-school-bathroom' },
      { title: '급식 동작 연습', body: '쟁반을 옮겨보고 다 먹은 그릇을 둘 곳을 아이와 정해요.', cardId: 'before-school-lunch-practice' },
    ],
  },
  school: {
    title: '초등학교 1학년, 학교에서 마주치는 일',
    cardsTitle: '학교 상황별 돌봄',
    source: schoolCareSources.firstGrade,
    items: [
      { title: '급식 시간', body: '받을 때, 먹을 때, 정리할 때 중 어디서 어려웠는지 함께 살펴요.', cardId: 'school-asking-for-help' },
      { title: '친구와 쉬는 시간', body: '놀이에 끼고 싶을 때 아이가 꺼낼 수 있는 말을 같이 골라요.', cardId: 'school-peer-joining' },
      { title: '하교와 돌봄교실', body: '오늘 수업 뒤 어디로 갈지, 헷갈리면 누구에게 물을지 맞춰봐요.', cardId: 'school-after-class' },
    ],
  },
};

export function CareGuide({ cards, initialAge, initialStage, initialCard }: { cards: CareCard[]; initialAge: string; initialStage?: string; initialCard?: string }) {
  const [age, setAge] = useState(initialAge);
  const [topic, setTopic] = useState('');
  const showDevelopment = hasDevelopmentGuide(age);
  const topicsBelowGuide = showDevelopment && age !== 'infant';
  const ageLabel = ages.find((item) => item.id === age)?.label;
  const available = cards.filter((card) => (!age || inAgeChoice(age, card.age)) && (!topic || card.topic === topic));
  const linkedCard = age === initialAge && !topic ? initialCard : undefined;
  const overview = ageGuidance[age];
  const cardsTitle = topicsBelowGuide ? `${ageLabel} 상황별 돌봄` : overview?.cardsTitle ?? '이럴 때 어떻게 할까요?';
  const topicPicker = (
    <fieldset>
      <legend>궁금한 주제</legend>
      <div className="filter-options">
        <button type="button" aria-pressed={!topic} onClick={() => setTopic('')} className="chip">모든 주제</button>
        {topics.map((item) => <button type="button" key={item.id} aria-pressed={topic === item.id} onClick={() => setTopic(item.id)} className="chip">{item.title}</button>)}
      </div>
    </fieldset>
  );

  function reset() {
    setAge('');
    setTopic('');
  }

  return (
    <>
      <div className="filters">
        <div className="filter-heading"><h2><SlidersHorizontal size={19} aria-hidden="true" /> 연령별 돌봄 안내</h2>{(age || topic) && <button type="button" className="text-link" onClick={reset}><RotateCcw size={15} aria-hidden="true" /> 선택 초기화</button>}</div>
        <fieldset><legend>아이의 연령</legend><div className="filter-options">
          <button type="button" aria-pressed={!age} onClick={() => setAge('')} className="chip">모든 연령</button>
          {ageChoices.map((item) => <button type="button" key={item.id} aria-pressed={age === item.id} onClick={() => { setAge(item.id); setTopic(''); }} className="chip">{item.label}</button>)}
        </div></fieldset>
        {!showDevelopment && topicPicker}
      </div>
      {showDevelopment && <DevelopmentGuide key={age} age={age} initialStage={age === initialAge ? initialStage : undefined} />}
      {age !== 'infant' && <>
      {!age && <section className="dashboard-panel care-intro" aria-labelledby="infant-intro-title"><div><h2 id="infant-intro-title">돌 전 아기 발달과 돌봄</h2><p>신생아부터 돌 전까지, 월령 구간별로 아기가 보일 수 있는 모습과 돌봄 예시를 살펴보세요.</p></div><button type="button" className="button outline" onClick={() => { setAge('infant'); setTopic(''); }}>돌 전 발달 보기</button></section>}
      {overview && (
        <section className="dashboard-panel care-overview" aria-labelledby="school-care-overview">
          <h2 id="school-care-overview">{overview.title}</h2>
          <dl>{overview.items.map(({ title, body, cardId }) => (
            <div key={cardId}>
              <dt><Link className="care-overview-link" href={`/care?age=${age}&card=${cardId}#${cardId}`}>{title} <ArrowRight size={15} aria-hidden="true" /></Link></dt>
              <dd>{body}</dd>
            </div>
          ))}</dl>
          <a className="card-source" href={overview.source.url} target="_blank" rel="noreferrer"><BookOpen size={16} aria-hidden="true" /> {overview.source.agency} · {overview.source.title} <ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (새 창)</span></a>
        </section>
      )}
      <div className="section-heading"><h2>{cardsTitle}</h2><span role="status">{available.length}개</span></div>
      {topicsBelowGuide && <div className="filters care-topic-filter">{topicPicker}</div>}
      {available.length ? <div className="care-grid">{available.map((card, index) => (
        <article className="care-detail" id={card.id} key={card.id} data-topic={card.topic}>
          <div className="care-tags"><span>{ages.find((item) => item.id === card.age)?.label}</span><span>{topics.find((item) => item.id === card.topic)?.title}</span></div>
          <h3>{card.title}</h3>
          <p className="care-situation">{card.situation}</p>
          <details className="care-card-details" open={linkedCard ? card.id === linkedCard : Boolean(age) && !topicsBelowGuide && index === 0}>
            <summary><span className="sr-only">{card.title} · </span>이렇게 해보세요 <ChevronDown size={18} aria-hidden="true" /></summary>
            <ol>{card.steps.map((step) => <li key={step}>{step}</li>)}</ol>
            <div className="care-example">
              <div><strong>{card.extraExamples?.length ? '아이에게 건넬 말' : '이렇게 말해 보세요'}</strong><p>“{card.example}”</p></div>
              {card.extraExamples?.map(({ label, text }) => <div key={label}><strong>{label}</strong><p>“{text}”</p></div>)}
            </div>
            <p className="care-note">{card.note}</p>
            <a className="card-source" href={card.source.url} target="_blank" rel="noreferrer"><BookOpen size={16} aria-hidden="true" /> {card.source.agency} · 출처 보기 <ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> ({card.source.title}, 새 창)</span></a>
          </details>
        </article>
      ))}</div> : <div className="empty-state"><FilterX size={30} /><h3>이 조합의 카드는 아직 없어요</h3><p>다른 연령이나 주제를 선택해 보세요.</p><button className="button outline" type="button" onClick={reset}>모든 카드 보기</button></div>}
      </>}
    </>
  );
}
