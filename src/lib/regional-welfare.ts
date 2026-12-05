import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { regionalFosterSupport, type RegionalProgram } from '@/data/regional-foster-support';
import { regionCodes, wholeCity, type Region } from '@/lib/regions';

const endpoint = 'https://apis.data.go.kr/B554287/LocalGovernmentWelfareInformations/LcgvWelfarelist';
const bokjiro = 'https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/';
const parser = new XMLParser({ parseTagValue: false, processEntities: false });
const fosterContext = /가정위탁|위탁가정|위탁아동|위탁부모|위탁보호/u;
const provinceAliases: Record<string, readonly string[]> = {
  강원특별자치도: ['강원도'],
  전북특별자치도: ['전라북도'],
};

export type RegionalSupport = {
  programs: RegionalProgram[];
  live: boolean;
};

type XmlObject = Record<string, unknown>;
const object = (node: unknown): XmlObject | undefined => node && typeof node === 'object' && !Array.isArray(node) ? node as XmlObject : undefined;
const clean = (value: unknown) => typeof value === 'string' ? value.trim().replace(/\s+/gu, ' ') : '';

export function regionalProgramSource(id: string) {
  const query = new URLSearchParams({ policy: id, wlfareInfoId: id, wlfareInfoReldBztpCd: '02' });
  return `${bokjiro}moveTWAT52011M.do?${query}`;
}

export function regionalBokjiroSearch(region: Region) {
  const codes = regionCodes(region);
  const query = new URLSearchParams({ tabId: '2', searchTerm: '가정위탁', sidoCd: codes.province });
  if (codes.district) query.set('sggCd', codes.district);
  return `${bokjiro}moveTWAT52005M.do?${query}`;
}

function welfareRows(node: unknown): XmlObject[] {
  if (Array.isArray(node)) return node.flatMap(welfareRows);
  const entry = object(node);
  if (!entry) return [];
  if (Object.hasOwn(entry, 'servId')) return [entry];
  return Object.values(entry).flatMap(welfareRows);
}

function parsePrograms(xml: string, region: Region, scope: 'district' | 'province'): RegionalProgram[] {
  if (XMLValidator.validate(xml) !== true) throw new Error('지자체 복지서비스 응답 형식 오류');
  const data = object(parser.parse(xml));
  const root = object(data?.wantedList ?? data?.response);
  const code = clean(object(root?.header)?.resultCode ?? root?.resultCode);
  if (!root || !/^0+$/u.test(code)) throw new Error('지자체 복지서비스 응답 오류');

  const provinces = [region.province, ...(provinceAliases[region.province] ?? [])];
  const items: RegionalProgram[] = [];
  for (const row of welfareRows(root.body ?? root)) {
    const id = clean(row.servId);
    const title = clean(row.servNm);
    const description = clean(row.servDgst);
    if (!/^WLF\d{8}$/u.test(id) || !title || !fosterContext.test((title + description).replace(/\s/gu, ''))) continue;
    if (!provinces.includes(clean(row.ctpvNm))) continue;

    const district = clean(row.sggNm);
    if (scope === 'district' ? district !== region.district : district && !['전체', '시 전체', '도 전체'].includes(district)) continue;
    items.push({ id, province: region.province, district: scope === 'district' ? region.district : undefined, title, description, department: clean(row.bizChrDeptNm) });
  }
  return items;
}

async function requestPrograms(key: string, region: Region, scope: 'district' | 'province', signal: AbortSignal) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    serviceKey: key.includes('%') ? decodeURIComponent(key) : key,
    pageNo: '1', numOfRows: '100', srchKeyCode: '003', searchWrd: '가정위탁', ctpvNm: region.province,
  }).toString();
  if (scope === 'district') url.searchParams.set('sggNm', region.district);
  const response = await fetch(url, { cache: 'no-store', redirect: 'error', signal });
  if (!response.ok) throw new Error('지자체 복지서비스 조회 실패');
  return parsePrograms(await response.text(), region, scope);
}

export async function loadRegionalSupport(region: Region): Promise<RegionalSupport> {
  const fallback = regionalFosterSupport
    .filter((item) => item.province === region.province && (!item.district || item.district === region.district))
    .sort((left, right) => Number(Boolean(right.district)) - Number(Boolean(left.district)));
  const key = process.env.DATA_GO_KR_LOCAL_SERVICE_KEY?.trim() || process.env.DATA_GO_KR_SERVICE_KEY?.trim();
  if (!key) return { programs: fallback, live: false };

  try {
    const signal = AbortSignal.timeout(4200);
    const programs = region.district === wholeCity
      ? await requestPrograms(key, region, 'province', signal)
      : (await Promise.all([
          requestPrograms(key, region, 'district', signal),
          requestPrograms(key, region, 'province', signal),
        ])).flat();
    return { programs: [...new Map(programs.map((program) => [program.id, program])).values()], live: true };
  } catch {
    return { programs: fallback, live: false };
  }
}
