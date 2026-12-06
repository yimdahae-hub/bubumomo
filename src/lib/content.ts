export const brandName = '부부모모';
export const finderName = '정책·돌봄 찾기';
export const bokjiro = 'https://www.bokjiro.go.kr';
export const officialGuide = 'https://www.ncrc.or.kr/ncrc/cm/cntnts/cntntsView.do?cntntsId=1247&mi=1280';
export const fosterFaq = 'https://dayforchild.ncrc.or.kr/sub3_7.php';
export const familyReturnLaw = 'https://www.law.go.kr/법령/아동복지법/제16조';
export const supportPhone = '1577-1406';
export const supportTel = 'tel:15771406';

export const examples = [
  { id: 'apply', title: '가정위탁은 어디에 신청하나요?', question: '가정위탁을 신청하려면 어디에 문의하나요?' },
  { id: 'bank', title: '아이 통장에 어떤 서류가 필요해요?', question: '위탁아동 명의 통장을 만들려면 어떤 서류가 필요한가요?' },
  { id: 'support', title: '위탁가정에는 어떤 지원이 있나요?', question: '위탁가정에서 받을 수 있는 지원에는 어떤 것이 있나요?' },
  { id: 'return', title: '원가정 복귀는 어떻게 결정하나요?', question: '원가정 복귀는 어떻게 결정하나요?' },
] as const;

export const finderExamples = [
  ...examples,
  { id: 'school-lunch', title: '초1 아이가 급식 시간을 힘들어해요', question: '초1 아이가 급식 시간을 힘들어해요.' },
  { id: 'infant-rolling', title: '5개월 아기가 뒤집으려다 멈춰요', question: '5개월 아기가 뒤집으려다 멈춰요.' },
  { id: 'region-all', title: '부산 남구에서 초1 아이를 키워요', question: '부산 남구에서 초1 위탁아동을 키우는데 받을 수 있는 지원이 있을까요?' },
] as const;

export const ages = [
  { id: 'infant', label: '0~11개월', name: '영아기' },
  { id: 'toddler', label: '1~2세', name: '걸음마기' },
  { id: 'preschool', label: '3~6세', name: '유아기' },
  { id: 'before-school', label: '7~8세', name: '입학 준비와 초등 1학년' },
  { id: 'school', label: '7~8세', name: '초등 1학년' },
] as const;

/** What a carer picks from. Entering school and the first school year are shown as one band, 7~8세. */
export const ageChoices = ages.filter(({ id }) => id !== 'school');
export const inAgeChoice = (choice: string, age: string) => choice === age || (choice === 'before-school' && age === 'school');

export const topics = [
  { id: 'play', title: '놀이' },
  { id: 'routine', title: '생활 습관' },
  { id: 'communication', title: '대화' },
  { id: 'adaptation', title: '새로운 환경 적응' },
] as const;

export type PolicySource = {
  id: string;
  agency: string;
  title: string;
  url: string;
  section: string;
  region: string;
  checkedOn: string;
  effectiveOn: string | null;
  keywords: string[];
  summary: string;
};

export type CareCard = {
  id: string;
  age: string;
  topic: string;
  title: string;
  situation: string;
  steps: string[];
  example: string;
  extraExamples?: { label: string; text: string }[];
  note: string;
  source: { title: string; agency: string; url: string };
};

export type Citation = Pick<PolicySource, 'id' | 'title' | 'agency' | 'section' | 'url' | 'checkedOn' | 'effectiveOn' | 'region' | 'summary'>;

export type WelfareItem = { id: string; title: string; description: string; url: string };

export type RegionalAnswer = {
  place: string;
  live: boolean;
  checkedOn: string;
  programs: { id: string; title: string; scope: string; description?: string; department?: string; href: string }[];
  moreHref: string;
  pageHref: string;
};

export type CareMatch = { title: string; label: string; summary: string; href: string };

export type Answer = {
  status: 'answered' | 'insufficient';
  mode: 'ai' | 'reference';
  claims: { text: string; source: Citation }[];
  checks: string[];
  inquiry: string;
  warning?: string;
  welfareItems?: WelfareItem[];
  welfareUnavailable?: boolean;
  understood?: string[];
  /** A short conversational answer the model wrote from retrieved items. */
  reply?: string;
  /** What the vector search found for this question, most similar first. */
  retrieval?: { title: string; kind: 'policy' | 'care' | 'stage' | 'manual' | 'guide'; similarity: number }[];
  guides?: { title: string; pages: string; text: string; source: string }[];
  excerpts?: { title: string; page: number; text: string }[];
  regional?: RegionalAnswer;
  careMatches?: CareMatch[];
};

export type CareFinderAnswer = {
  kind: 'care';
  mode?: 'ai';
  matches: CareMatch[];
  needsAge?: boolean;
  browse?: { label: string; href: string };
};

export type FinderAnswer = Answer | CareFinderAnswer;
