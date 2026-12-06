import { neon } from '@neondatabase/serverless';
import { NextRequest, NextResponse } from 'next/server';
import { secret } from '@/lib/policy-ai';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const set = (name: string) => Boolean(process.env[name]?.trim());
const brief = (error: unknown) => (error instanceof Error ? `${error.name}: ${error.message}` : 'error').replace(/[A-Za-z0-9_\-]{24,}/gu, '…').slice(0, 140);

/** Calls OpenAI with the configured key and reports only the HTTP status and OpenAI's error code. */
async function openai(path: string, body: object) {
  if (!set('OPENAI_API_KEY')) return 'no OPENAI_API_KEY';
  try {
    const base = process.env.OPENAI_BASE_URL?.replace(/\/+$/u, '') || 'https://api.openai.com/v1';
    const response = await fetch(`${base}${path}`, {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(15000),
      headers: { Authorization: `Bearer ${secret(process.env.OPENAI_API_KEY)}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.ok) return 'ok';
    const error = (await response.json().catch(() => ({})) as { error?: { code?: string; type?: string; param?: string } }).error;
    return `HTTP ${response.status} ${error?.code ?? error?.type ?? ''} ${error?.param ?? ''}`.trim();
  } catch (error) { return brief(error); }
}

async function database() {
  if (!set('DATABASE_URL')) return 'no DATABASE_URL';
  try {
    const sql = neon(process.env.DATABASE_URL!.trim());
    await sql.query('CREATE EXTENSION IF NOT EXISTS vector');
    const rows = await sql.query("SELECT to_regclass('wefam_knowledge') AS name") as { name: string | null }[];
    if (!rows[0]?.name) return 'ok, not indexed yet';
    const count = await sql.query('SELECT count(*)::int AS n FROM wefam_knowledge') as { n: number }[];
    return `ok, ${count[0].n} rows`;
  } catch (error) { return brief(error); }
}

async function welfare() {
  const key = process.env.DATA_GO_KR_SERVICE_KEY?.trim();
  if (!key) return 'no DATA_GO_KR_SERVICE_KEY';
  try {
    const url = new URL('https://apis.data.go.kr/B554287/NationalWelfareInformationsV001/NationalWelfarelistV001');
    url.search = new URLSearchParams({ serviceKey: key.includes('%') ? decodeURIComponent(key) : key, callTp: 'L', pageNo: '1', numOfRows: '1', srchKeyCode: '003', searchWrd: '가정위탁' }).toString();
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    const text = await response.text();
    const code = text.match(/<(?:resultCode|returnReasonCode)>([^<]*)</u)?.[1];
    const message = text.match(/<(?:resultMessage|returnAuthMsg|errMsg)>([^<]*)</u)?.[1];
    return `HTTP ${response.status} ${code ?? ''} ${message ?? text.slice(0, 60).replace(/\s+/gu, ' ')}`.trim();
  } catch (error) { return brief(error); }
}

/** Reports which connections are configured, as yes/no only. With ?probe=1 it also tries each connection once. No key or value is ever returned. */
export async function GET(request: NextRequest) {
  const status = {
    ai: set('OPENAI_API_KEY') || set('AI_GATEWAY_API_KEY'),
    vectorStore: set('DATABASE_URL'),
    welfareData: set('DATA_GO_KR_SERVICE_KEY'),
    regionalData: set('DATA_GO_KR_LOCAL_SERVICE_KEY'),
    environment: process.env.VERCEL_ENV ?? 'local',
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
  };
  if (request.nextUrl.searchParams.get('probe') !== '1') return NextResponse.json(status, { headers: { 'Cache-Control': 'no-store' } });

  // Shape of the stored key only: its length and the public prefix that shows which service issued it.
  const raw = process.env.OPENAI_API_KEY ?? '';
  const key = secret(raw);
  const keyShape = { length: key.length, prefix: key.match(/^(?:sk-(?:proj|svcacct|admin|ant|or)?-?|vck_|AIza|gsk_|xai-)/u)?.[0] ?? 'other', lines: raw.trim().split(/\r?\n/u).length, quoted: /^["']/u.test(raw.trim()), deployment: process.env.VERCEL_DEPLOYMENT_ID?.slice(-6) ?? null };
  const model = process.env.OPENAI_MODEL || 'gpt-6.2-sol';
  const embedding = process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small';
  const [answer, plain, embeddings, db, welfareData] = await Promise.all([
    openai('/responses', { model, store: false, reasoning: { effort: 'low' }, max_output_tokens: 64, input: 'ping' }),
    openai('/responses', { model, store: false, max_output_tokens: 64, input: 'ping' }),
    openai('/embeddings', { model: embedding, input: ['ping'] }),
    database(), welfare(),
  ]);
  return NextResponse.json({ ...status, keyShape, probe: { model, answer, answerWithoutReasoning: plain, embedding, embeddings, database: db, welfare: welfareData } }, { headers: { 'Cache-Control': 'no-store' } });
}
