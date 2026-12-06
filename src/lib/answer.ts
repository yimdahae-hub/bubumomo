import { regionalCatalogCheckedOn } from '@/data/regional-foster-support';
import { careCardMatch, searchCare } from '@/lib/care-search';
import { childStage } from '@/lib/child-stage';
import { ages, type Answer, type FinderAnswer, type RegionalAnswer } from '@/lib/content';
import { knowledgeCareMatch, manualExcerpt, supportGuide } from '@/lib/knowledge';
import { aiConfigured, answerFromKnowledge, embedTexts, embeddingModel, planQuestion, type ChatTurn, type QuestionPlan } from '@/lib/policy-ai';
import { policySources, referenceAnswer, searchPolicy, sourceCitation } from '@/lib/policy-search';
import { loadRegionalSupport, regionalBokjiroSearch, regionalProgramSource } from '@/lib/regional-welfare';
import { detectRegion, regionLabel, regionalSupportHref, type Region } from '@/lib/regions';
import { searchKnowledge, vectorStoreConfigured, type QueryRunner } from '@/lib/vector-store';
import { findRelatedWelfare } from '@/lib/welfare';

const supportTerms = /지원|혜택|보조금|수당|양육비|받을수|도움받/u;
const fosterTerms = /위탁|보호대상아동|보호아동/u;

async function regionalAnswer(region: Region): Promise<RegionalAnswer> {
  const { programs, live } = await loadRegionalSupport(region);
  return {
    place: regionLabel(region),
    live,
    checkedOn: regionalCatalogCheckedOn,
    programs: programs.slice(0, 4).map(({ id, title, description, department, district, province }) => ({
      id, title, description, department, scope: `${district || province} 사업`, href: regionalProgramSource(id),
    })),
    moreHref: regionalBokjiroSearch(region),
    pageHref: regionalSupportHref(region),
  };
}

/** Retrieval first: embed the question, search pgvector, and let the model answer from what was found. */
async function retrieve(question: string, history: ChatTurn[], note = '') {
  if (!aiConfigured() || !vectorStoreConfigured()) return undefined;
  try {
    const query = [history.at(-1)?.question, question, note].filter(Boolean).join('\n');
    return await searchKnowledge(query, { embed: embedTexts, model: embeddingModel(), limit: 9, run: options.run, keywords: question });
  } catch (error) {
    console.warn('Wefam knowledge search unavailable', error instanceof Error ? error.message.slice(0, 80) : '');
  }
}

const options: { run?: QueryRunner } = {};
/** Lets tests point the knowledge search at another Postgres. */
export function useQueryRunner(run: QueryRunner | undefined) { options.run = run; }

export type Household = { region?: Region; months?: number; note: string };

export async function answerQuestion(question: string, history: ChatTurn[] = [], household?: Household): Promise<FinderAnswer> {
  let plan: QuestionPlan | null = null;
  let warning = aiConfigured() ? undefined : 'AI 연결 전에는 검토한 공식 자료를 보여드려요.';
  // Guides are filed by age band ("0~11개월", "3~5세"), so the search also gets the band the child's months fall in.
  const band = household?.months === undefined ? '' : household.months < 12 ? '0~11개월 아기' : household.months < 24 ? '12~23개월 아이' : household.months < 36 ? '24~35개월 아이' : household.months < 84 ? `만 ${Math.floor(household.months / 12)}세 유아 3~5세` : '초등학생';
  const hits = await retrieve(question, history, [household?.note, band].filter(Boolean).join(', '));
  // The model reads the saved region and age as part of the question; keyword fallbacks keep using the words the carer typed.
  const asked = household ? `${question}\n(보호자가 저장해 둔 정보: ${household.note})` : question;
  try {
    // Without a vector store the model picks from the full reviewed list instead.
    plan = hits?.length ? await answerFromKnowledge(asked, history, hits) : await planQuestion(asked);
  } catch (error) {
    console.warn('Wefam policy provider unavailable', error instanceof Error && /^model HTTP \d{3}$/.test(error.message) ? error.message : 'response unavailable');
    warning = 'AI 답변을 불러오지 못해 검토한 공식 자료를 보여드려요.';
  }

  // Without the model, fall back to the keyword search so every question still gets reviewed material.
  const compact = question.replace(/\s/gu, '');
  const keywordCare = searchCare(question);
  const earlier = history.map((turn) => turn.question).reverse();
  const detected = supportTerms.test(compact) && (fosterTerms.test(compact) || !keywordCare)
    ? detectRegion(question) ?? earlier.map(detectRegion).find(Boolean) ?? household?.region : undefined;
  const region = plan ? (plan.topic === 'care' || plan.topic === 'other' ? undefined : plan.region ?? detected) : detected;
  const wantsPolicy = plan ? plan.topic === 'policy' || plan.topic === 'both' : !keywordCare || Boolean(region);

  const planned = [
    ...(plan?.careIds?.flatMap((id) => knowledgeCareMatch(id) ?? []) ?? []),
    ...(plan?.careCardIds.flatMap((id) => careCardMatch(id) ?? []) ?? []),
  ];
  const grounded = Boolean(hits?.length && plan);
  // For a care question from a carer whose child's age is saved, the guide for that exact stage is always worth offering.
  const stage = household?.months === undefined ? undefined : childStage(household.months);
  const ownStage = plan && plan.topic !== 'policy' && plan.topic !== 'other' && stage?.stage ? knowledgeCareMatch(`stage:${stage.age}:${stage.stage}`) : undefined;
  const careMatches = [...new Map([...planned, ...(ownStage ? [ownStage] : []), ...(grounded || plan?.topic === 'policy' ? [] : keywordCare?.matches ?? [])].map((match) => [match.href, match])).values()].slice(0, 3);
  const retrieval = hits?.map(({ doc, similarity }) => ({ title: doc.title, kind: doc.kind, similarity: Math.round(similarity * 1000) / 1000 }));

  const excerpts = plan?.careIds?.flatMap((id) => manualExcerpt(id) ?? []).slice(0, 3) ?? [];
  const guides = plan?.careIds?.flatMap((id) => supportGuide(id) ?? []).slice(0, 3) ?? [];
  const quoted = { ...(excerpts.length ? { excerpts } : {}), ...(guides.length ? { guides } : {}) };

  // A grounded care or small-talk answer needs no policy cards: the reply and its care links are the whole answer.
  if (grounded && plan && !wantsPolicy && !region) {
    return {
      status: careMatches.length || excerpts.length || guides.length ? 'answered' : 'insufficient', mode: 'ai', claims: [], checks: [], inquiry: '',
      reply: plan.reply ?? (careMatches.length ? '질문과 가까운 육아길잡이를 찾았어요. 아래 내용을 살펴보세요.' : '이 부분은 정확한 답변을 드리기 어려워요. 가정위탁 상담 전화나 지역 가정위탁지원센터에 문의해 보세요.'),
      ...(careMatches.length ? { careMatches } : {}), ...quoted, retrieval,
    };
  }

  if (!wantsPolicy && !region) {
    if (careMatches.length) return { kind: 'care', matches: careMatches, ...(planned.length ? { mode: 'ai' as const } : { needsAge: keywordCare?.needsAge }) };
    if (keywordCare) return keywordCare;
    if (plan?.age) return { kind: 'care', matches: [], browse: { label: '연령별 돌봄 보기', href: `/care?age=${plan.age}` } };
  }

  let sources = plan?.sources.length ? plan.sources : grounded ? [] : searchPolicy(question);
  if (!sources.length && region) sources = policySources.filter(({ id }) => id === 'foster-local-benefits');
  const bank = /통장|계좌|은행/u.test(question);
  if (bank && sources.length) sources = policySources.filter(({ id }) => id === 'foster-guardian-scope');

  const reference = referenceAnswer(question, sources, warning);
  const answer: Answer = plan ? {
    status: bank ? 'insufficient' : plan.status,
    mode: 'ai',
    claims: sources.map((source) => ({ text: source.summary, source: sourceCitation(source) })),
    checks: plan.checks.length ? plan.checks : reference.checks,
    inquiry: plan.inquiry || reference.inquiry,
    ...(plan.reply ? { reply: plan.reply } : {}),
    ...(retrieval ? { retrieval } : {}),
    ...quoted,
  } : reference;

  const [regional, welfare] = await Promise.all([
    region ? regionalAnswer(region).catch(() => undefined) : undefined,
    findRelatedWelfare(question).then(
      (welfareItems) => welfareItems.length ? { welfareItems } : {},
      () => ({ welfareUnavailable: true }),
    ),
  ]);

  const ageLabel = ages.find(({ id }) => id === plan?.age)?.label;
  const understood = [
    ...(regional ? [`지역 · ${regional.place}`] : []),
    ...(ageLabel ? [`아이 나이 · ${ageLabel}`] : []),
    ...(plan && sources.length ? [`찾은 자료 · ${sources.map(({ section }) => section).join(', ')}`] : []),
  ];
  return {
    ...answer, ...welfare,
    ...(regional ? { regional } : {}),
    ...(careMatches.length ? { careMatches } : {}),
    ...(understood.length ? { understood } : {}),
  };
}
