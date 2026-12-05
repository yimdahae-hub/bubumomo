import { NextResponse } from 'next/server';
import { loadWelfareCatalog, welfareConfigured } from '@/lib/welfare';

export async function GET() {
  if (!welfareConfigured()) return NextResponse.json({ error: '공공데이터 API가 연결되면 이용할 수 있어요.' }, { status: 503 });

  try {
    const items = (await loadWelfareCatalog()).slice(0, 10);
    return NextResponse.json({ items }, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=600' } });
  } catch {
    return NextResponse.json({ error: '목록을 불러오지 못했어요. 복지로에서 확인해 주세요.' }, { status: 502 });
  }
}
