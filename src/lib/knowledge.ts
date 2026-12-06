import { careCards } from '@/data/care-cards';
import { developmentSupportGuides } from '@/data/development-support';
import manualChunks from '@/data/manual-chunks.json';
import { manualSource } from '@/lib/manual-source';
import { developmentStages } from '@/data/development-guides';
import { ages, type CareMatch } from '@/lib/content';
import { careCardMatch } from '@/lib/care-search';
import { policySources } from '@/lib/policy-search';

export type KnowledgeKind = 'policy' | 'care' | 'stage' | 'manual' | 'guide';
export type KnowledgeDoc = { id: string; kind: KnowledgeKind; title: string; text: string };

const manualExcerpts = new Map<string, { title: string; page: number; text: string }>();

const ageLabel = (id: string) => ages.find((age) => age.id === id)?.label ?? '';
const stageHref = (age: string, stage: string) => `/care?age=${age}&stage=${stage}#${age}-stage-detail`;
const stageMatches = new Map<string, CareMatch>();

/** Every item the app can answer from, written as one searchable text each. Reviewed cards are one unit each; the manual is cut into page-numbered passages. */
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
  ...developmentSupportGuides.map((guide): KnowledgeDoc => ({
    id: `guide:${guide.id}`, kind: 'guide', title: guide.title,
    text: `${guide.title}\n${guide.text}\n(${guide.source} ${guide.pages}쪽 요약)`,
  })),
  ...manualChunks.map((chunk): KnowledgeDoc => {
    const id = `manual:${chunk.id}`;
    const title = chunk.section.replace(/^(?:\d{2}|[Ⅰ-Ⅶ]|부록 \d+)\s+/u, '');
    manualExcerpts.set(id, { title, page: chunk.page, text: chunk.text });
    return {
      id, kind: 'manual', title: `${title} · 매뉴얼 ${chunk.page}쪽`,
      text: `${manualSource.agency} ${manualSource.title} 원문 발췌. ${chunk.chapter} · ${title} (${chunk.page}쪽)\n${chunk.text}`,
    };
  }),
];

export const knowledgeById = new Map(knowledgeDocs.map((doc) => [doc.id, doc]));

/** Turns a retrieved care card or development stage into the link card the answer shows. */
export function knowledgeCareMatch(id: string): CareMatch | undefined {
  return id.startsWith('care:') ? careCardMatch(id.slice(5)) : stageMatches.get(id);
}

/** The verbatim manual passage behind a retrieved id, for showing next to an answer with its page number. */
export function manualExcerpt(id: string) {
  return manualExcerpts.get(id);
}

const supportGuides = new Map(developmentSupportGuides.map((guide) => [`guide:${guide.id}`, guide]));

/** The summarised guidebook card behind a retrieved id, shown with its page numbers. */
export function supportGuide(id: string) {
  const guide = supportGuides.get(id);
  return guide && { title: guide.title, pages: guide.pages, text: guide.text, source: guide.source };
}

const bigrams = (text: string) => { const compact = text.replace(/[^\p{L}\p{N}]/gu, ''); return new Set(Array.from({ length: Math.max(compact.length - 1, 0) }, (_, index) => compact.slice(index, index + 2))); };
const lexicon = knowledgeDocs.map((doc) => ({ doc, title: bigrams(doc.title), body: bigrams(doc.text) }));
const rarity = new Map<string, number>();
for (const { body } of lexicon) for (const pair of body) rarity.set(pair, (rarity.get(pair) ?? 0) + 1);

/**
 * Word-level match to back up the vector search: finds items that share rare character pairs with the question,
 * so an exact term such as "추적검사 요망" reaches its card even when the embedding ranks it low.
 */
export function keywordMatches(question: string, limit = 2): KnowledgeDoc[] {
  const asked = [...bigrams(question)];
  if (asked.length < 7) return [];
  const weight = (pair: string) => Math.log(knowledgeDocs.length / (rarity.get(pair) ?? knowledgeDocs.length));
  const total = asked.reduce((sum, pair) => sum + weight(pair), 0) || 1;
  return lexicon
    .map(({ doc, title, body }) => ({ doc, score: asked.reduce((sum, pair) => sum + (title.has(pair) ? 2 : body.has(pair) ? 1 : 0) * weight(pair), 0) / total }))
    .filter(({ doc, score }) => doc.kind !== 'manual' && score >= 0.45)
    .sort((left, right) => right.score - left.score).slice(0, limit).map(({ doc }) => doc);
}
