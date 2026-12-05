import bokjiroCatalog from '@/data/regional-bokjiro-catalog.json';

export type RegionalProgram = {
  id: string;
  province: string;
  district?: string;
  title: string;
  description?: string;
  department?: string;
  updatedOn?: string;
  supportType?: string;
  applicationMethod?: string;
};

export const regionalCatalogCheckedOn = '2026-12-01';

// Each program is listed under the jurisdiction shown on its Bokjiro detail page.
const checkedPrograms: readonly RegionalProgram[] = [
  {
    id: 'WLF00002230', province: '서울특별시', district: '강동구',
    title: '취약계층아동 위문격려',
    description: '가정위탁 보호아동과 아동복지시설에서 지내는 아동에게 명절과 어린이날에 격려금을 지원해요.',
    department: '강동구청 아동청소년과', updatedOn: '2026-07-23',
  },
  {
    id: 'WLF00002533', province: '부산광역시', district: '남구',
    title: '아동복지 지원(가정위탁 수학여행 지원)',
    description: '남구에 등록된 가정위탁아동 세대에 수학여행 자부담 비용과 격려금을 지원하는 사업이에요.',
    updatedOn: '2026-07-03',
  },
  {
    id: 'WLF00004410', province: '부산광역시',
    title: '가정위탁 아동 양육수당 지원',
    description: '가정위탁 보호아동의 양육비를 지원하는 부산광역시 사업이에요.',
    updatedOn: '2026-08-20',
  },
  {
    id: 'WLF00004442', province: '인천광역시',
    title: '가정위탁아동 양육비 지원사업',
    description: '가정위탁 보호 대상 아동의 양육에 필요한 비용을 지원하는 인천광역시 사업이에요.',
    department: '인천광역시 아동정책과', updatedOn: '2026-07-03',
  },
  {
    id: 'WLF00000984', province: '인천광역시',
    title: '가정위탁아동 진로지원 사업',
    description: '가정위탁아동의 학업과 진로를 돕는 사업이에요. 지원 항목마다 대상 연령이나 재학 요건이 달라요.',
    department: '인천광역시 아동정책과', updatedOn: '2026-07-03',
  },
  {
    id: 'WLF00003496', province: '강원특별자치도', district: '춘천시',
    title: '가정위탁아동 양육보조금 지원',
    description: '춘천시에 거주하는 가정위탁아동의 양육비를 지원해요. 복지로에서 접수하는 곳과 지급 기준을 확인할 수 있어요.',
  },
  {
    id: 'WLF00001040', province: '경기도', district: '안양시',
    title: '가정위탁 아동지원',
    description: '안양시에서 가정위탁 보호 대상으로 결정된 아동에게 명절 위문품을 지원하는 사업이에요.',
  },
  {
    id: 'WLF00006363', province: '경기도', district: '화성시',
    title: '가정위탁아동 생필품비 지원',
    description: '가정위탁 보호아동의 기본 생활에 필요한 물품 비용을 지원하는 화성시 사업이에요.',
  },
  {
    id: 'WLF00003433', province: '전남광주통합특별시', district: '영암군',
    title: '가정위탁아동 지원',
    description: '가정위탁아동 양육비, 명절 비용, 상해보험료 등을 지원해요. 항목별 지원 조건은 복지로에서 확인할 수 있어요.',
    department: '영암군 가족행복과', updatedOn: '2026-08-06',
  },
  {
    id: 'WLF00002054', province: '제주특별자치도', district: '서귀포시',
    title: '저소득아동보호지원(가정위탁아동 등)',
    description: '지원 대상 가정위탁아동의 겨울나기 비용, 문화활동비, 학습비 등을 지원하는 사업이에요.',
  },
  {
    id: 'WLF00005255', province: '경상남도', district: '하동군',
    title: '가정위탁아동 양육비 지원',
    description: '가정위탁 보호아동의 연령에 따라 양육비를 지원하는 하동군 사업이에요.',
    department: '하동군 가족정책과', updatedOn: '2026-08-11',
  },
];

const programs = new Map<string, RegionalProgram>(bokjiroCatalog.map((program) => [program.id, program]));
for (const program of checkedPrograms) programs.set(program.id, { ...programs.get(program.id), ...program });

export const regionalFosterSupport = [...programs.values()];
