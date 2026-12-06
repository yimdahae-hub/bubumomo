import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Reports which connections are configured, as yes/no only. No value is ever returned. */
export function GET() {
  const set = (name: string) => Boolean(process.env[name]?.trim());
  return NextResponse.json({
    ai: set('OPENAI_API_KEY') || set('AI_GATEWAY_API_KEY'),
    vectorStore: set('DATABASE_URL'),
    welfareData: set('DATA_GO_KR_SERVICE_KEY'),
    regionalData: set('DATA_GO_KR_LOCAL_SERVICE_KEY'),
    environment: process.env.VERCEL_ENV ?? 'local',
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
  }, { headers: { 'Cache-Control': 'no-store' } });
}
