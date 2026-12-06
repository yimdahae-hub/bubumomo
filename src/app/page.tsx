import Link from 'next/link';
import { Baby, BookOpen, ExternalLink, FileCheck2, HandCoins, HouseHeart, Landmark, MessageSquareText, NotebookPen, Phone, Sprout, WalletCards } from 'lucide-react';
import { HomeQuestion } from '@/components/home-question';
import { HomeStage } from '@/components/home-stage';
import { ages, brandName, examples, finderName, officialGuide, supportPhone, supportTel } from '@/lib/content';

const policyIcons = { apply: FileCheck2, bank: WalletCards, support: HandCoins, return: HouseHeart };
const ageIcons = { infant: Baby, toddler: Sprout, preschool: BookOpen, 'before-school': BookOpen, school: BookOpen };
const policyDescriptions = { apply: '신청 기관과 절차', bank: '계좌 개설과 제출 서류', support: '양육보조금과 지역별 지원', return: '복귀 신청과 결정 절차' };
const shortcuts = [
  { id: 'policy', href: '/ask', label: finderName, icon: MessageSquareText },
  { id: 'care', href: '/care', label: '육아길잡이', icon: BookOpen },
  { id: 'journal', href: '/journal', label: '우리의 기록', icon: NotebookPen },
  { id: 'about', href: '/about', label: '가정위탁 안내', icon: Landmark },
];

export default function Home() {
  return (
    <div className="container home">
      <header className="home-heading">
        <h1>{brandName}</h1>
        <p>가정위탁 가족을 위한 길잡이</p>
      </header>

      <nav className="home-shortcuts" aria-label="홈 바로가기">
        {shortcuts.map(({ id, href, label, icon: Icon }) => (
          <Link key={id} href={href} className={`home-shortcut ${id}`}>
            <span className="shortcut-icon"><Icon size={24} strokeWidth={1.85} aria-hidden="true" /></span>
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="home-stage-area"><HomeStage /></div>

      <div className="dashboard-grid">
        <section className="dashboard-panel" aria-labelledby="policy-search-heading">
          <div className="panel-heading"><h2 id="policy-search-heading">궁금하신 것이 있으신가요?</h2></div>
          <HomeQuestion />
          <h3 className="policy-list-heading">자주 찾는 정책</h3>
          <div className="policy-list">
            {examples.map((example) => {
              const Icon = policyIcons[example.id];
              return <Link key={example.id} href={`/ask?example=${example.id}`} className="policy-row"><span className={`row-icon ${example.id}`}><Icon size={21} aria-hidden="true" /></span><span><strong>{example.title}</strong><small>{policyDescriptions[example.id]}</small></span></Link>;
            })}
          </div>
        </section>
        <div className="home-aside">
          <section className="dashboard-panel" aria-labelledby="care-by-age">
            <div className="panel-heading"><h2 id="care-by-age">우리 아이 나이에 맞는 돌봄</h2><Link href="/care" className="text-link">전체 보기</Link></div>
            <div className="age-links">
              {ages.map(({ id, name, label }) => {
                const Icon = ageIcons[id];
                return <Link key={id} href={`/care?age=${id}`}><Icon size={20} aria-hidden="true" /><span><strong>{label}</strong><small>{name}</small></span></Link>;
              })}
            </div>
          </section>
          <section className="dashboard-panel home-support" aria-labelledby="home-support-heading">
            <div className="panel-heading"><h2 id="home-support-heading">가정위탁 상담</h2></div>
            <a href={supportTel} className="info-link"><Phone size={20} aria-hidden="true" /><span><strong>{supportPhone}</strong><small>가정위탁 상담 및 신청 문의</small></span></a>
            <a href={officialGuide} target="_blank" rel="noreferrer" className="info-link"><ExternalLink size={19} aria-hidden="true" /><span><strong>지역 센터 찾기</strong><small>아동권리보장원 공식 연락처</small></span><span className="sr-only"> (새 창)</span></a>
          </section>
        </div>
      </div>
    </div>
  );
}
