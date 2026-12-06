import { NextRequest, NextResponse } from 'next/server';
import { answerQuestion } from '@/lib/answer';
import { ageInWords } from '@/lib/child-stage';
import type { ChatTurn } from '@/lib/policy-ai';
import { getRegion, regionLabel } from '@/lib/regions';

export const runtime = 'nodejs';
export const maxDuration = 60;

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
  if (Number(request.headers.get('content-length')) > 12000) return response({ error: '질문은 240자 안으로 적어 주세요.' }, 413);
  if (shouldThrottle(request)) return response({ error: '질문이 잠시 많아요. 1분 뒤 다시 시도해 주세요.' }, 429);

  const raw = await request.text();
  if (raw.length > 12000) return response({ error: '질문은 240자 안으로 적어 주세요.' }, 413);
  let input: unknown;
  try { input = JSON.parse(raw); } catch { return response({ error: '질문을 다시 입력해 주세요.' }, 400); }
  const question = input && typeof input === 'object' && 'question' in input && typeof input.question === 'string' ? input.question.normalize('NFKC').trim() : '';
  if (question.length < 3 || question.length > 240) return response({ error: '질문을 3~240자로 적어 주세요.' }, 400);
  if (markers.test(question)) return response({ error: '개인정보로 보이는 내용이 있어요. 지우고 다시 질문해 주세요.' }, 400);

  // Earlier turns only help the model follow a conversation; anything malformed or sensitive-looking is ignored.
  const turns = input && typeof input === 'object' && 'history' in input && Array.isArray(input.history) ? input.history : [];
  const history: ChatTurn[] = turns.slice(-3).flatMap((turn: unknown) => {
    if (!turn || typeof turn !== 'object' || !('question' in turn) || !('reply' in turn) || typeof turn.question !== 'string' || typeof turn.reply !== 'string') return [];
    const asked = turn.question.normalize('NFKC').trim().slice(0, 240);
    return asked && !markers.test(asked) ? [{ question: asked, reply: turn.reply.normalize('NFKC').trim().slice(0, 700) }] : [];
  });

  // What the carer saved on their device and chose to add: only a region from the known list and an age in whole months.
  const saved = input && typeof input === 'object' && 'household' in input && input.household && typeof input.household === 'object' ? input.household as Record<string, unknown> : {};
  const region = getRegion(String(saved.province ?? ''), String(saved.district ?? ''));
  const months = Number.isInteger(saved.months) && Number(saved.months) >= 0 && Number(saved.months) < 300 ? Number(saved.months) : undefined;
  const household = region || months !== undefined ? { region, months, note: [region && `사는 곳 ${regionLabel(region)}`, months !== undefined && `아이 나이 ${ageInWords(months)}`].filter(Boolean).join(', ') } : undefined;

  return response(await answerQuestion(question, history, household));
}
