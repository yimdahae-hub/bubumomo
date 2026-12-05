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
