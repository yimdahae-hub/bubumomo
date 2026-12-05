import { XMLParser } from 'fast-xml-parser';
import type { WelfareItem } from '@/lib/content';

const endpoint = 'https://apis.data.go.kr/B554287/NationalWelfareInformationsV001/NationalWelfarelistV001';
const detailPage = 'https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do';
const parser = new XMLParser({ parseTagValue: false, processEntities: false });
const fosterContext = /가정위탁|위탁가정|위탁아동|위탁부모|위탁보호/u;
const benefitTopics = [
  /양육보조금|양육비|보호비/u,
  /심리치료|심리검사|양육상담/u,
  /상해보험|의료비/u,
  /아동용품|용품구입비/u,
] as const;

type WelfareRow = { servId?: string; servNm?: string; servDgst?: string };
type WelfareResponse = {
  wantedList?: { resultCode?: string; servList?: WelfareRow | WelfareRow[] };
  OpenAPI_ServiceResponse?: unknown;
};

let catalog: { value: Promise<WelfareItem[]>; expires: number } | undefined;

const compact = (text: string) => text.normalize('NFKC').replace(/[^\p{L}\p{N}]/gu, '');
const clean = (value: unknown) => typeof value === 'string' ? value.trim().replace(/\s+/gu, ' ') : '';

export function welfareConfigured() {
  return Boolean(process.env.DATA_GO_KR_SERVICE_KEY?.trim());
}

async function requestWelfareCatalog(key: string): Promise<WelfareItem[]> {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    serviceKey: key.includes('%') ? decodeURIComponent(key) : key,
    callTp: 'L',
    pageNo: '1',
    numOfRows: '20',
    srchKeyCode: '003',
    searchWrd: '가정위탁',
  }).toString();
  const response = await fetch(url, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(4200) });
  if (!response.ok) throw new Error('복지로 조회 실패');
  const data = parser.parse(await response.text()) as WelfareResponse;
  const list = data.wantedList;
  if (!list || typeof list !== 'object' || data.OpenAPI_ServiceResponse || (list.resultCode && !/^0+$/u.test(list.resultCode))) throw new Error('복지로 응답 오류');

  const items = new Map<string, WelfareItem>();
  for (const row of [list.servList ?? []].flat()) {
    const id = clean(row?.servId);
    const title = clean(row?.servNm);
    if (!/^WLF\d{8}$/u.test(id) || !title || items.has(id)) continue;
    const detail = new URL(detailPage);
    detail.search = new URLSearchParams({ wlfareInfoId: id, wlfareInfoReldBztpCd: '01' }).toString();
    items.set(id, { id, title, description: clean(row?.servDgst), url: detail.href });
  }
  return [...items.values()];
}

export async function loadWelfareCatalog() {
  const key = process.env.DATA_GO_KR_SERVICE_KEY?.trim();
  if (!key) return [];
  if (catalog && catalog.expires > Date.now()) return catalog.value;

  const value = requestWelfareCatalog(key);
  catalog = { value, expires: Date.now() + 3_600_000 };
  try {
    return await value;
  } catch (error) {
    if (catalog?.value === value) catalog = undefined;
    throw error;
  }
}

export async function findRelatedWelfare(question: string): Promise<WelfareItem[]> {
  const text = compact(question);
  const specificTopics = benefitTopics.filter((topic) => topic.test(text));
  const isSupportQuestion = /지원|혜택|보조금/u.test(text.replaceAll('위탁지원센터', ''));
  if (!welfareConfigured() || !fosterContext.test(text) || (!isSupportQuestion && !specificTopics.length)) return [];
  if (/친권|원가정복귀|통장|계좌|은행/u.test(text)) return [];

  const items = await loadWelfareCatalog();
  return items.filter(({ title, description }) => {
    const content = compact(title + ' ' + description);
    return fosterContext.test(content) && (!specificTopics.length || specificTopics.some((topic) => topic.test(content)));
  }).sort((left, right) => Number(fosterContext.test(compact(right.title))) - Number(fosterContext.test(compact(left.title)))).slice(0, 3);
}
