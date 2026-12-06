/**
 * Regional foster care support centres, from the list on page 197 of the 2025 centre manual (아동권리보장원).
 * Provinces use the names in municipalities.json. Sejong has no centre of its own in the list, so it points to the national line only.
 */
export type FosterCenter = { name: string; address: string; phone: string };

export const fosterCentersCheckedSource = '아동권리보장원 「가정위탁지원센터 업무매뉴얼」(2025) 197쪽';

const centers: Record<string, FosterCenter[]> = {
  서울특별시: [{ name: '서울가정위탁지원센터', address: '서울 종로구 지봉로 29(창신동) 금호팔레스 8층', phone: '02-325-9080' }],
  부산광역시: [{ name: '부산가정위탁지원센터', address: '부산 동구 중앙대로 494 죽림회관 7층(범일동)', phone: '051-758-8801' }],
  대구광역시: [{ name: '대구가정위탁지원센터', address: '대구 동구 아양로 291 1층', phone: '053-656-2510' }],
  인천광역시: [{ name: '인천가정위탁지원센터', address: '인천 부평구 부흥로294번길 4 8층', phone: '032-866-1226' }],
  울산광역시: [{ name: '울산가정위탁지원센터', address: '울산 남구 중앙로 216 안강빌딩 4층', phone: '052-286-1548' }],
  대전광역시: [{ name: '대전가정위탁지원센터', address: '대전광역시 중구 보문로 246 804호', phone: '042-242-5240' }],
  강원특별자치도: [{ name: '강원가정위탁지원센터', address: '강원도 춘천시 후석로379번길 27 2층', phone: '033-255-1406' }],
  경기도: [
    { name: '경기북부가정위탁지원센터', address: '경기 의정부시 가금로 29 7층', phone: '031-821-9117' },
    { name: '경기남부가정위탁지원센터', address: '경기도 수원시 영통구 영통로214번길 9 7층', phone: '031-234-3980' },
  ],
  경상남도: [{ name: '경남가정위탁지원센터', address: '경상남도 창원시 의창구 원이대로 271 5층', phone: '055-237-1226' }],
  경상북도: [{ name: '경북가정위탁지원센터', address: '경북 경주시 안강읍 비화원로 10-4 1층', phone: '054-705-3600' }],
  전남광주통합특별시: [
    { name: '광주가정위탁지원센터', address: '광주 서구 상무대로 955번길 1, 3층 301호', phone: '062-351-1206' },
    { name: '전남가정위탁지원센터', address: '전라남도 목포시 해양대학로 28', phone: '061-279-1225' },
    { name: '전남동부가정위탁지원센터', address: '전남 순천시 저전길 84', phone: '061-744-1964' },
  ],
  전북특별자치도: [{ name: '전북가정위탁지원센터', address: '전라북도 전주시 완산구 팔달로 232 6층', phone: '063-288-7770' }],
  충청남도: [{ name: '충남가정위탁지원센터', address: '충청남도 천안시 서북구 봉정로 321 3층', phone: '041-577-1226' }],
  충청북도: [{ name: '충북가정위탁지원센터', address: '충청북도 청주시 서원구 신성화로 41, 5층', phone: '043-250-1226' }],
  제주특별자치도: [{ name: '제주가정위탁지원센터', address: '제주특별자치도 제주시 연삼로 22 3층', phone: '064-747-3273' }],
};

/** Every centre, grouped by province, in the order people usually look for them. */
export const fosterCenterGroups = Object.entries(centers).map(([province, list]) => ({ province, list }));

export function fosterCentersIn(province: string): FosterCenter[] {
  return Object.hasOwn(centers, province) ? centers[province] : [];
}
