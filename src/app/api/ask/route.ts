import { NextRequest, NextResponse } from 'next/server';
import { regionalCatalogCheckedOn } from '@/data/regional-foster-support';
import { careCardMatch, searchCare } from '@/lib/care-search';
import { ages, type Answer, type FinderAnswer, type RegionalAnswer } from '@/lib/content';
import { aiConfigured, planQuestion, type QuestionPlan } from '@/lib/policy-ai';
import { policySources, referenceAnswer, searchPolicy, sourceCitation } from '@/lib/policy-search';
import { loadRegionalSupport, regionalBokjiroSearch, regionalProgramSource } from '@/lib/regional-welfare';
import { detectRegion, regionLabel, regionalSupportHref, type Region } from '@/lib/regions';
import { findRelatedWelfare } from '@/lib/welfare';

export const runtime = 'nodejs';
export const maxDuration = 25;

const markers = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b0\d{1,2}[- .]?\d{3,4}[- .]?\d{4}\b|\b\d{6}[- ]?[1-8]\d{6}\b|(?:실명|아동 이름|아이 이름|생년월일|주소|보호 사유)\s*(?:은|는|:)\s*\S+/iu;
const requestWindows = new Map<string, { count: number; expires: number }>();
const maxPerMinute = 10;

function shouldThrottle(request: NextRequest) {
  const now = Date.now();
  const client = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'local';
  for (const [key, value] of requestWindows) if (value.expires <= now) requestWindows.delete(key);
  const entry = requestWindows.get(client);
  if (entry && entry.count >= maxPerMinute) return true;
  if (entry) entry.count += 1;
  else if (requestWindows.size >= 1000) return true;
  else requestWindows.set(client, { count: 1, expires: now + 60_000 });
  return false;
}

const response = (body: unknown, status = 200) => NextResponse.json(body, {
  status, headers: { 'Cache-Control': 'no-store', ...(status === 429 ? { 'Retry-After': '60' } : {}) },
});

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;

  try {
    const { host } = new URL(origin);
    const forwardedHost = process.env.VERCEL === '1' ? request.headers.get('x-forwarded-host') : null;
    return host === request.headers.get('host') || host === forwardedHost;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return response({ error: '정책·돌봄 찾기 화면에서 다시 시도해 주세요.' }, 403);
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return response({ error: '질문을 다시 입력해 주세요.' }, 415);
  if (Number(request.headers.get('content-length')) > 3000) return response({ error: '질문은 240자 안으로 적어 주세요.' }, 413);
  if (shouldThrottle(request)) return response({ error: '질문이 잠시 많아요. 1분 뒤 다시 시도해 주세요.' }, 429);

  const raw = await request.text();
  if (raw.length > 3000) return response({ error: '질문은 240자 안으로 적어 주세요.' }, 413);
  let input: unknown;
  try { input = JSON.parse(raw); } catch { return response({ error: '질문을 다시 입력해 주세요.' }, 400); }
  const question = input && typeof input === 'object' && 'question' in input && typeof input.question === 'string' ? input.question.normalize('NFKC').trim() : '';
  if (question.length < 3 || question.length > 240) return response({ error: '질문을 3~240자로 적어 주세요.' }, 400);
  if (markers.test(question)) return response({ error: '개인정보로 보이는 내용이 있어요. 지우고 다시 질문해 주세요.' }, 400);

  return response(await answerQuestion(question));
}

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

async function answerQuestion(question: string): Promise<FinderAnswer> {
  let plan: QuestionPlan | null = null;
  let warning = aiConfigured() ? undefined : 'AI 연결 전에는 검토한 공식 자료를 보여드려요.';
  try {
    plan = await planQuestion(question);
  } catch (error) {
    console.warn('Wefam policy provider unavailable', error instanceof Error && /^model HTTP \d{3}$/.test(error.message) ? error.message : 'response unavailable');
    warning = 'AI 답변을 불러오지 못해 검토한 공식 자료를 보여드려요.';
  }

  // Without the model, fall back to the keyword search so every question still gets reviewed material.
  const compact = question.replace(/\s/gu, '');
  const keywordCare = searchCare(question);
  const detected = supportTerms.test(compact) && (fosterTerms.test(compact) || !keywordCare) ? detectRegion(question) : undefined;
  const region = plan ? (plan.topic === 'care' || plan.topic === 'other' ? undefined : plan.region ?? detected) : detected;
  const wantsPolicy = plan ? plan.topic === 'policy' || plan.topic === 'both' : !keywordCare || Boolean(region);

  const planned = plan?.careCardIds.flatMap((id) => careCardMatch(id) ?? []) ?? [];
  const careMatches = [...new Map([...planned, ...(plan?.topic === 'policy' ? [] : keywordCare?.matches ?? [])].map((match) => [match.href, match])).values()].slice(0, 3);

  if (!wantsPolicy && !region) {
    if (careMatches.length) return { kind: 'care', matches: careMatches, ...(planned.length ? { mode: 'ai' as const } : { needsAge: keywordCare?.needsAge }) };
    if (keywordCare) return keywordCare;
    if (plan?.age) return { kind: 'care', matches: [], browse: { label: '연령별 돌봄 보기', href: `/care?age=${plan.age}` } };
  }

  let sources = plan?.sources.length ? plan.sources : searchPolicy(question);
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
