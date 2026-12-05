import { careCards } from '@/data/care-cards';
import { developmentStages } from '@/data/development-guides';
import { ages, type CareMatch } from '@/lib/content';
import { careCardMatch } from '@/lib/care-search';
import { policySources } from '@/lib/policy-search';

export type KnowledgeKind = 'policy' | 'care' | 'stage';
export type KnowledgeDoc = { id: string; kind: KnowledgeKind; title: string; text: string };

const ageLabel = (id: string) => ages.find((age) => age.id === id)?.label ?? '';
const stageHref = (age: string, stage: string) => `/care?age=${age}&stage=${stage}#${age}-stage-detail`;
const stageMatches = new Map<string, CareMatch>();

/** Every reviewed item the app can show, written as one searchable text each. One item is one retrieval unit, so nothing is chunked. */
export const knowledgeDocs: readonly KnowledgeDoc[] = [
  ...policySources.map((source): KnowledgeDoc => ({
    id: `policy:${source.id}`, kind: 'policy', title: `${source.title} · ${source.section}`,
    text: `가정위탁 제도 안내. ${source.agency} ${source.title} · ${source.section}\n${source.summary}\n관련 표현: ${source.keywords.join(', ')}`,
  })),
  ...careCards.map((card): KnowledgeDoc => ({
    id: `care:${card.id}`, kind: 'care', title: card.title,
    text: `육아 상황별 돌봄. 아이 나이 ${ageLabel(card.age)}. ${card.title}\n상황: ${card.situation}\n해볼 방법: ${card.steps.join(' ')}\n말 예시: ${card.example}`,
  })),
  ...Object.entries(developmentStages).flatMap(([age, stages]) => stages.map((stage): KnowledgeDoc => {
    const id = `stage:${age}:${stage.id}`;
    stageMatches.set(id, { title: stage.title, label: stage.label, summary: stage.activity[0], href: stageHref(age, stage.id) });
    return {
      id, kind: 'stage', title: `${stage.label} 발달 · ${stage.title}`,
      text: `아이 발달과 돌봄. ${stage.label}. ${stage.title}\n몸과 움직임: ${stage.behavior.join(' ')}\n소통: ${stage.communication.join(' ')}${'emotions' in stage && stage.emotions ? `\n감정: ${stage.emotions.join(' ')}` : ''}\n이렇게 해보세요: ${stage.activity.join(' ')}`,
    };
  })),
];

export const knowledgeById = new Map(knowledgeDocs.map((doc) => [doc.id, doc]));

/** Turns a retrieved care card or development stage into the link card the answer shows. */
export function knowledgeCareMatch(id: string): CareMatch | undefined {
  return id.startsWith('care:') ? careCardMatch(id.slice(5)) : stageMatches.get(id);
}
