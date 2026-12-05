import records from '@/data/policy-sources.json';
import type { Answer, Citation, PolicySource } from '@/lib/content';

const sources: PolicySource[] = records;
export const policySources: readonly PolicySource[] = sources;
const compact = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const synonyms = [
  [/지원받|받을수있는지원|어떤지원|혜택|보조금/u, ' 지원 혜택 양육보조금'],
  [/계좌|통장|은행/u, ' 계좌 개설 은행'],
  [/신청|되고싶|맡고싶/u, ' 가정위탁 신청'],
  [/문의|어디|연락/u, ' 문의처'],
] as const;

function isFamilyReturnQuestion(text: string) {
  return /가정복귀|가정으로복귀/u.test(text)
    || (/원가정|위탁/u.test(text) && /복귀|돌아가|돌려보내/u.test(text))
    || (/친부모|친권자|후견인/u.test(text) && /데려|돌아가|돌려|복귀/u.test(text));
}

export function searchPolicy(question: string) {
  const original = compact(question);
  const bank = /계좌|통장|은행/u.test(original) && /위탁|아동|아이|보호자|통장만들|계좌개설/u.test(original);
  const support = /지원받|받을수있는지원|어떤지원|혜택|보조금|지원금/u.test(original);
  const apply = !support && /위탁(?:가정|부모)?(?:을|이|가)?(?:신청|되려|되고싶|하려)|^(?:저도)?아이를맡고싶/u.test(original);
  const expanded = compact(question + synonyms.filter(([pattern]) => pattern.test(original)).map(([, value]) => value).join(' '));

  if (bank) return sources.filter(({ id }) => id === 'foster-guardian-scope');
  if (isFamilyReturnQuestion(original)) {
    return sources.filter(({ id }) => id.startsWith('foster-family-return-')).reverse();
  }
  if (!apply && !/위탁|보호대상아동|양육보조금|보호조치/u.test(original)) return [];
  if (/위탁/u.test(original) && /입양/u.test(original)) return sources.filter(({ id }) => id === 'foster-family-return-principle');

  return sources.filter((source) => source.region === '전국').map((source) => {
    const concept = (support && source.id === 'foster-local-benefits') || (apply && source.id === 'foster-application');
    const score = source.keywords.reduce((total, keyword) => {
      const token = compact(keyword);
      if (token.length < 2) return total;
      if (original.includes(token)) return total + token.length + 2;
      return expanded.includes(token) ? total + 1 : total;
    }, concept ? 5 : 0);
    return { source, score };
  }).filter(({ score }) => score >= 4).sort((left, right) => right.score - left.score).slice(0, 3).map(({ source }) => source);
}

export function sourceCitation({ id, title, agency, section, url, checkedOn, effectiveOn, region, summary }: PolicySource): Citation {
  return { id, title, agency, section, url, checkedOn, effectiveOn, region, summary };
}

export function referenceAnswer(question: string, sources: PolicySource[], warning?: string): Answer {
  const bank = /계좌|통장|은행/u.test(question);
  const returning = !bank && sources.some(({ id }) => id === 'foster-family-return-process');
  const regional = /지원금|보조금|지원\s*금액|얼마|지역|지자체/u.test(question);
  if (returning) {
    return {
      status: /우리\s*(아이|집)|이번|당장|오늘|언제/u.test(question) ? 'insufficient' : 'answered',
      mode: 'reference',
      claims: sources.map((source) => ({ text: source.summary, source: sourceCitation(source) })),
      checks: ['아이의 상황에 맞는 절차와 복귀 준비는 담당 가정위탁지원센터 또는 관할 지자체에 확인해 주세요.'],
      inquiry: '이 상황에서 가정 복귀 여부는 누가 어떤 절차로 판단하고, 아이를 위해 무엇을 준비하면 좋을까요?',
      warning,
    };
  }
  const inquiry = bank
    ? '위탁아동 명의 계좌를 개설할 때, 보호자가 가져갈 서류와 추가 동의가 필요한지 알려주실 수 있나요?'
    : regional
      ? '우리 지역에서 위탁가정이 신청할 수 있는 지원과 신청 조건, 필요한 서류를 알려주실 수 있나요?'
      : '가정위탁과 관련해 어떤 절차를 밟아야 하는지, 필요한 서류와 담당 부서를 알려주실 수 있나요?';
  const hasSpecificRequest = bank || regional;

  return {
    status: sources.length === 0 || hasSpecificRequest ? 'insufficient' : 'answered',
    mode: 'reference',
    claims: sources.slice(0, 2).map((source) => ({ text: source.summary, source: sourceCitation(source) })),
    checks: bank ? ['은행별 제출 서류와 이 상황에서의 권한은 은행과 관할 가정위탁지원센터에 확인해 주세요.']
      : regional ? ['지원 대상과 금액은 관할 지자체 또는 가정위탁지원센터에 확인해 주세요.']
        : sources.length ? ['신청에 필요한 서류와 일정은 접수 기관에 확인해 주세요.'] : [],
    inquiry,
    warning,
  };
}
