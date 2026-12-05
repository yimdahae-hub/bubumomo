import municipalities from '@/data/municipalities.json';

const directory: Readonly<Record<string, { code: string; districts: Record<string, string> }>> = municipalities;
export const provinces = Object.keys(directory);
export const wholeCity = '시 전체';

export type Region = { province: string; district: string };

export function districtsIn(province: string) {
  return Object.hasOwn(directory, province) ? Object.keys(directory[province].districts) : [];
}

export function getRegion(province: string, district: string): Region | undefined {
  if (districtsIn(province).includes(district)) return { province, district };
}

export function regionalSupportHref({ province, district }: Region) {
  const query = new URLSearchParams({ view: 'region', province, district });
  return `/ask?${query}#regional-support`;
}

export function regionCodes({ province, district }: Region) {
  return { province: directory[province].code, district: directory[province].districts[district] };
}

const provinceSuffix = /(?:특별자치시|특별자치도|통합특별시|특별시|광역시|도)$/u;
const provinceAliases: [string, string][] = [
  ...provinces.flatMap((name): [string, string][] => [[name, name], [name.replace(provinceSuffix, ''), name]]),
  ['충북', '충청북도'], ['충남', '충청남도'], ['경북', '경상북도'], ['경남', '경상남도'],
  ['전라북도', '전북특별자치도'], ['강원도', '강원특별자치도'], ['제주도', '제주특별자치도'],
  ['전라남도', '전남광주통합특별시'], ['전남', '전남광주통합특별시'], ['광주광역시', '전남광주통합특별시'], ['광주', '전남광주통합특별시'],
];
provinceAliases.sort((left, right) => right[0].length - left[0].length);

/** Resolves a loosely written district ("남구", "춘천") inside a known province. A missing or unknown district means the whole province. */
export function resolveRegion(province: string, district = ''): Region | undefined {
  const name = provinceAliases.find(([alias]) => alias === province.trim())?.[1];
  if (!name) return;
  const districts = districtsIn(name);
  const wanted = district.replace(/\s/gu, '');
  const match = wanted && (districts.find((item) => item === wanted)
    || districts.find((item) => wanted.length >= 2 && item.replace(/[시군구]$/u, '') === wanted.replace(/[시군구]$/u, '')));
  return { province: name, district: match || wholeCity };
}

/** Finds a region written in everyday words, such as "부산 남구" or "춘천시". */
export function detectRegion(question: string): Region | undefined {
  const text = question.normalize('NFKC').replace(/[^\p{L}\p{N}]/gu, '');
  const province = provinceAliases.find(([alias]) => text.includes(alias));
  if (province) {
    const rest = text.replace(province[0], ' ');
    const districts = districtsIn(province[1]).filter((item) => item !== wholeCity).sort((left, right) => right.length - left.length);
    const district = districts.find((item) => rest.includes(item))
      || districts.find((item) => item.length >= 3 && rest.includes(item.replace(/[시군구]$/u, '')));
    return { province: province[1], district: district || wholeCity };
  }

  const named = provinces.flatMap((name) => districtsIn(name)
    .filter((item) => item.length >= 3 && text.includes(item))
    .map((item) => ({ province: name, district: item })));
  if (named.length === 1) return named[0];
}

export function regionLabel({ province, district }: Region) {
  return district === wholeCity ? province : `${province} ${district}`;
}
