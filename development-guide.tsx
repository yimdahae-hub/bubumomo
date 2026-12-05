'use client';

import { useState } from 'react';
import { BookOpen, ExternalLink, Hand, HeartHandshake, MessageCircle, Smile, Users } from 'lucide-react';
import { developmentStages, type DevelopmentAge, type DevelopmentStage } from '@/data/development-guides';

const introduction = {
  infant: { title: '돌 전 아기 발달과 돌봄', text: '월령 구간을 골라 이 무렵에 보일 수 있는 모습과 돌봄 예시를 살펴보세요.' },
  toddler: { title: '1~2세 발달과 돌봄', text: '첫돌부터 세 돌 전까지, 이 무렵 아이가 보일 수 있는 말과 행동을 살펴보세요.' },
  preschool: { title: '3~6세 발달과 돌봄', text: '만 나이를 골라 이 무렵 아이가 말을 하고, 감정을 표현하고, 친구와 노는 모습을 살펴보세요.' },
};

export function DevelopmentGuide({ age, initialStage }: { age: DevelopmentAge; initialStage?: string }) {
  const isInfant = age === 'infant';
  const isPreschool = age === 'preschool';
  const stages: DevelopmentStage[] = developmentStages[age];
  const [stage, setStage] = useState(initialStage ?? stages[0].id);
  const detail = stages.find(({ id }) => id === stage) ?? stages[0];
  const behavior = { title: isInfant ? '몸과 손의 움직임' : '행동과 놀이', items: detail.behavior, icon: Hand };
  const communication = { title: isInfant ? '표정·소리·반응' : '말과 이해', items: detail.communication, icon: MessageCircle };
  const activity = { title: '이렇게 해보세요', items: detail.activity, icon: HeartHandshake };
  const sections = isPreschool ? [
    { ...communication, title: '말과 이야기' },
    { title: '감정 표현', items: detail.emotions ?? [], icon: Smile },
    { ...behavior, title: '친구와 놀이', icon: Users },
    activity,
  ] : isInfant ? [behavior, communication, activity] : [communication, behavior, activity];
  const sources = detail.relatedSource ? [detail.source, detail.relatedSource] : [detail.source];
  const detailId = `${age}-stage-detail`;

  return (
    <section className="dashboard-panel development-guide" data-age={age} aria-labelledby={`${age}-guide-title`}>
      <header>
        <h2 id={`${age}-guide-title`}>{introduction[age].title}</h2>
        <p>{introduction[age].text}</p>
      </header>
      <fieldset>
        <legend className="sr-only">{isPreschool ? '아이의 만 나이' : '아이의 월령 구간'}</legend>
        <div className="development-stages">
          {stages.map(({ id, label }) => (
            <button className="chip" type="button" key={id} aria-pressed={detail.id === id} aria-controls={detailId} onClick={() => setStage(id)}>{label}</button>
          ))}
        </div>
      </fieldset>
      <article className="development-detail" id={detailId} aria-labelledby={`${age}-stage-title`}>
        <header aria-live="polite">
          <p className="development-detail-label">{detail.label}</p>
          <h3 id={`${age}-stage-title`}>{detail.title}</h3>
        </header>
        <dl className="development-sections">
          {sections.map(({ title, items, icon: Icon }) => (
            <div key={title}>
              <dt><Icon size={17} aria-hidden="true" /> {title}</dt>
              <dd><ul>{items.map((item) => <li key={item}>{item}</li>)}</ul></dd>
            </div>
          ))}
        </dl>
        <section className="development-examples" aria-labelledby={`${age}-examples-title`}>
          <h4 id={`${age}-examples-title`}>{isPreschool ? '집에서 이렇게 말해 보세요' : isInfant ? '일상에서 이렇게' : '집에서 이렇게'}</h4>
          <div className="development-example-grid">
            {detail.examples.map(({ title, text }) => (
              <div className="development-example" key={title}>
                <h5>{title}</h5>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>
        <footer>
          {sources.map((source) => (
            <div className="development-source" key={source.url}>
              <a className="card-source" href={source.url} target="_blank" rel="noreferrer"><BookOpen size={16} aria-hidden="true" /> {source.agency} · {source.title} <ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (새 창)</span></a>
              <p>자료 기준 · {source.range}</p>
            </div>
          ))}
        </footer>
      </article>
      <p className="development-note">{isInfant ? '아기마다' : '아이마다'} 발달 순서와 속도가 달라요. 이 글은 발달을 이해하기 위한 참고 자료예요. 걱정되는 점은 영유아 건강검진이나 소아청소년과에서 상담해 보세요.</p>
    </section>
  );
}
