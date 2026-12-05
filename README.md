# 부부모모

가정위탁 보호자를 위한 Next.js MVP입니다. 홈, 정책·돌봄 찾기, 육아길잡이, 우리의 기록, 가정위탁 안내 화면을 제공합니다.

우리의 기록은 기기와 브라우저의 IndexedDB에 저장됩니다. 애칭, 집에 온 날, 생일은 선택 사항입니다. 기록에 넣는 사진은 브라우저에서 크기를 줄여 한 장씩 저장합니다. 브라우저 데이터를 삭제하면 기록과 사진이 사라질 수 있습니다.

## 로컬에서 실행

Node.js 24와 npm이 필요합니다.

```powershell
npm ci
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다. 기본 상태에서는 정책 질문에 검수한 공식 자료를 보여주고, 돌봄 질문에는 연령과 상황에 맞는 육아길잡이 링크를 표시합니다. 아동의 이름과 보호 사유가 담긴 실제 사례는 입력하지 마세요.

## AI와 공식 자료 연결

`.env.example`을 개발 폴더의 `.env.local`로 복사하고 사용하는 환경변수만 설정합니다. `.env.local`을 Git에 올리거나 공유하지 마세요.

| 환경변수 | 용도 |
|---|---|
| `OPENAI_API_KEY` | OpenAI Responses API를 직접 쓰는 로컬 환경에서 사용 |
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway를 로컬에서 쓰는 경우 사용. Vercel에서 `VERCEL_OIDC_TOKEN`이 제공되면 그 인증도 지원 |
| `OPENAI_MODEL` | 기본 `gpt-6.2-sol` |
| `DATA_GO_KR_SERVICE_KEY` | [중앙부처복지서비스 오픈API](https://www.data.go.kr/data/15090532/openapi.do)의 일반 인증키(Decoding). 정책 질문에 관련 복지로 사업을 표시하고, 가정위탁 안내에서 복지서비스 목록을 열 수 있음 |
| `NAVER_CAFE_URL` | 안내 화면에서 열 카페의 `https://cafe.naver.com/...` 주소. 기본값은 `https://cafe.naver.com/fosterfamily` |

공공데이터포털에서 로그인한 뒤 **한국사회보장정보원_중앙부처복지서비스** 페이지에서 **활용신청**을 눌러 개발계정을 신청합니다. 상세기능을 고르는 경우 **복지서비스 목록조회**를 포함합니다. **마이페이지 → 오픈API → 개발계정**에서 승인된 신청을 열고 **일반 인증키(Decoding)**를 `.env.local`의 `DATA_GO_KR_SERVICE_KEY`에 입력한 뒤 서버를 다시 시작합니다.

정책 질문은 공식 자료의 근거 ID로 답변을 제한합니다. AI는 관련 근거를 고르고 확인할 점과 문의 문장을 작성합니다. 사실 설명·출처 링크·날짜는 검수한 데이터에서 표시합니다. 가정위탁 지원에 관한 질문에는 복지로에서 제공한 사업 요약과 상세 링크를 함께 표시합니다. 공공데이터 조회에는 `가정위탁`이라는 검색어만 보냅니다. 네이버 카페는 주소만으로 바로가기를 추가할 수 있습니다.

정책·돌봄 찾기의 지역별 지원은 [행정표준코드관리시스템의 법정동 목록](https://www.code.go.kr/stdcode/regCodeL.do)을 기준으로 지역을 고릅니다. 실시간 조회에는 공공데이터포털의 [한국사회보장정보원_지자체복지서비스](https://www.data.go.kr/data/15108347/openapi.do)에서 별도로 활용 신청하고 **지자체복지서비스 목록조회**를 포함합니다. 기존 키로 권한을 받았다면 `DATA_GO_KR_SERVICE_KEY`를 그대로 사용하고, 별도 키는 `DATA_GO_KR_LOCAL_SERVICE_KEY`에 넣습니다. 실시간 조회를 할 수 없으면 [복지로 지자체 복지서비스 공개 목록](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52005M.do?tabId=2)에서 2026-12-01에 `가정위탁`으로 확인한 사업의 이름, 관할 지역, 신청 방식, 공식 원문을 보여줍니다. 목록의 검색 결과 중 위탁가구 지원으로 분류되거나 제목·요약에 위탁 보호가 명시된 사업을 포함합니다.

정책 자료는 `src/data/policy-sources.json`에 있습니다. 육아길잡이의 상황별 돌봄은 `src/data/care-cards.ts`와 `src/data/school-care.ts`에, 연령대별 발달은 `src/data/development-guides.ts`에 연결된 자료에 있습니다. 정책의 시행일과 확인일을 구분하고, 지역별 적용 범위가 불확실하면 공통 안내와 기관 문의를 함께 표시합니다.

## 확인 및 배포 준비

```powershell
npm run lint
npm run build
npm start
```

Vercel 배포 시 Next.js 프리셋을 선택하고 필요한 서버 환경변수를 Preview와 Production에 각각 설정합니다. 공개 전에 `/api/ask`에 Vercel Firewall 호출 제한을 추가하고 실제 URL에서 정상 답변, 자료 부족, 출처 열기, 복사, 모바일 화면을 확인합니다. 앱의 메모리 제한은 인스턴스별로 동작합니다.

권장 시연 질문

- 가정위탁을 신청하려면 어디에 문의하나요?
- 위탁아동 명의 통장을 만들려면 어떤 서류가 필요한가요?
- 위탁가정에서 받을 수 있는 지원에는 어떤 것이 있나요?
