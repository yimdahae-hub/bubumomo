import { careCards } from '@/data/care-cards';
import { developmentStages, hasDevelopmentGuide, type DevelopmentStage } from '@/data/development-guides';
import { ages, type CareFinderAnswer, type CareMatch } from '@/lib/content';

type CareAge = (typeof ages)[number]['id'];
type AgeMatch = { age: CareAge; stage?: string };

const cardsById = new Map(careCards.map((card) => [card.id, card]));
const ageLabels = new Map<string, string>(ages.map(({ id, label }) => [id, id === 'school' ? '초등 1학년' : label]));
const policyTerms = /지원금|지원정책|지원제도|받을수있는지원|복지서비스|급식비|교육비|보조금|혜택|정책|서류|신청자격|신청절차|계좌|통장|은행|원가정|가정복귀|보호조치|친권|후견|위탁지원센터|가정위탁신청|친부모.*(?:데려|복귀)|입양/u;

const careTopics = [
  { pattern: /따돌|괴롭|왕따|다툼|다퉜|싸웠|친구가밀|놀림|같은일이반복/u, cards: ['school-peer-conflict', 'preschool-taking-turns'] },
  { pattern: /급식|식판|배식|학교점심/u, cards: ['school-asking-for-help', 'before-school-lunch-practice'] },
  { pattern: /친구|또래|쉬는시간|같이놀|안놀아|끼기|말을걸/u, cards: ['school-peer-joining', 'preschool-taking-turns'] },
  { pattern: /화장실|옷을내리|문이안열/u, cards: ['before-school-bathroom'] },
  { pattern: /하교|데리러|돌봄교실|마중/u, cards: ['school-after-class', 'school-first-route'] },
  { pattern: /등굣길|학교가는길|횡단보도|학교입구/u, cards: ['school-first-route'] },
  { pattern: /등교|아침준비|가방챙기|물병/u, cards: ['school-morning-routine', 'school-school-message', 'preschool-steps'] },
  { pattern: /준비물|알림장|안내장|학교알림|숙제/u, cards: ['school-school-message', 'before-school-notice'] },
  { pattern: /도움요청|도와달|선생님한테|선생님께말/u, cards: ['before-school-ask', 'school-asking-for-help'] },
  { pattern: /말이느|말을안|말을못|말을잘|말대신|손짓|가리킬|언어발달|옹알/u, cards: ['toddler-pointing', 'preschool-listening'] },
  { pattern: /등원|어린이집문|손을놓|낯가림|새교실/u, cards: ['toddler-separation', 'preschool-familiar-plan'] },
  { pattern: /옷입|옷갈아|소매|외출준비/u, cards: ['toddler-small-choices', 'preschool-steps'] },
  { pattern: /떼쓰|울어|울고|정리하자|놀이터에서안|놀이를끝|주저앉|화가|속상/u, cards: ['toddler-stop-playing', 'preschool-listening'] },
  { pattern: /장난감|놀잇감|블록|소꿉|역할놀이|손뼉/u, cards: ['preschool-taking-turns', 'toddler-rhythm', 'preschool-choice-play'] },
  { pattern: /그림책|한글|읽기|숫자|수학|책읽/u, cards: ['before-school-picture-books', 'school-learning', 'preschool-choice-play'] },
  { pattern: /학교얘기|학교이야기|말하기싫|하교하자마자/u, cards: ['school-daily-conversation'] },
];

function ageFromMonths(months: number): AgeMatch | undefined {
  if (months < 12) {
    const stage = months === 0 ? 'newborn' : ['1-3', '4-6', '7-9', '10-11'][Math.floor((months - 1) / 3)];
    return { age: 'infant', stage };
  }
  if (months < 36) return { age: 'toddler', stage: ['12-17', '18-23', '24-29', '30-35'][Math.floor((months - 12) / 6)] };
  return ageFromYears(Math.floor(months / 12));
}

function ageFromYears(years: number): AgeMatch | undefined {
  if (years < 3) return ageFromMonths(years * 12);
  if (years < 7) return { age: 'preschool', stage: years < 5 ? String(years) : '5-6' };
  if (years === 7) return { age: 'before-school' };
  if (years === 8) return { age: 'school' };
}

function findAge(question: string): AgeMatch | undefined {
  const text = question.replace(/\s+/gu, '');
  if (/예비초|입학전|입학준비|학교들어가기전/u.test(text)) return { age: 'before-school' };
  if (/초1(?!\d)|초등(?:학교)?1학년|초등1(?!\d)|초등(?:학교)?일학년/u.test(text)) return { age: 'school' };

  const months = text.match(/(?<!\d)(\d{1,2})(?:[~–-]\d{1,2})?(?:개월|월령)/u);
  if (months) return ageFromMonths(Number(months[1]));
  const years = text.match(/(?<!\d)(\d{1,2})(?:[~–-]\d{1,2})?(?:세|살)/u);
  if (years) return ageFromYears(Number(years[1]));
  if (/다섯살|여섯살/u.test(text)) return { age: 'preschool', stage: '5-6' };
  if (/네살/u.test(text)) return { age: 'preschool', stage: '4' };
  if (/세살|세돌/u.test(text)) return { age: 'preschool', stage: '3' };
  if (/두돌|두살/u.test(text)) return { age: 'toddler', stage: '24-29' };
  if (/첫돌|한살|돌막지난|돌지난/u.test(text)) return { age: 'toddler', stage: '12-17' };
  if (/신생아/u.test(text)) return { age: 'infant', stage: 'newborn' };
  if (/돌전|영아/u.test(text)) return { age: 'infant' };
  if (/어린이집|유치원/u.test(text)) return undefined;
  if (/초등|급식|쉬는시간|하교|알림장/u.test(text)) return { age: 'school' };
}

function stageResult({ age, stage }: AgeMatch, text: string): CareMatch | undefined {
  if (!hasDevelopmentGuide(age) || !stage) return;
  const entry: DevelopmentStage | undefined = developmentStages[age].find(({ id }) => id === stage);
  if (!entry) return;
  let section = entry.communication;
  if (/감정|속상|화가/u.test(text) && entry.emotions) section = entry.emotions;
  else if (/기어|뒤집|앉아|걷|뛰|손을뻗|친구|또래|놀이/u.test(text)) section = entry.behavior;
  return { title: entry.title, label: entry.label, summary: section[0], href: '/care?age=' + age + '&stage=' + entry.id + '#' + age + '-stage-detail' };
}

export function careCardMatch(id: string): CareMatch | undefined {
  const card = cardsById.get(id);
  if (!card) return;
  return {
    title: card.title,
    label: ageLabels.get(card.age) || '육아길잡이',
    summary: card.steps[0],
    href: '/care?age=' + card.age + '&card=' + card.id + '#' + card.id,
  };
}

export function searchCare(question: string): CareFinderAnswer | null {
  const text = question.normalize('NFKC').replace(/[^\p{L}\p{N}]/gu, '');
  if (policyTerms.test(text)) return null;

  const age = findAge(question);
  const matchedTopics = careTopics.filter(({ pattern }) => pattern.test(text));
  const wantsDevelopment = /발달|월령|개월|신생아|돌전|첫돌|두돌|세돌|언어|옹알|뒤집|앉아|배밀|기어|감정|친구|또래|놀이/u.test(text);
  const matches: CareMatch[] = [];
  const referencedCards = new Set(matchedTopics.flatMap(({ cards }) => cards));
  for (const id of referencedCards) {
    const match = careCardMatch(id);
    if (match && (!age || cardsById.get(id)?.age === age.age)) matches.push(match);
  }

  if (age && (wantsDevelopment || !matches.length)) {
    const stage = stageResult(age, text);
    if (stage) matches.unshift(stage);
  }
  if (matches.length) return { kind: 'care', matches: matches.slice(0, 3), needsAge: !age && matches.some((match) => match.label !== matches[0].label) };

  if (!age && !matchedTopics.length && !/육아|돌봄|발달/u.test(text)) return null;
  const label = age ? ageLabels.get(age.age) || '연령별 돌봄' : '연령별 돌봄';
  return {
    kind: 'care',
    matches: [],
    browse: { label: age ? label + ' 돌봄 보기' : '육아길잡이 전체 보기', href: age ? '/care?age=' + age.age : '/care' },
  };
}
