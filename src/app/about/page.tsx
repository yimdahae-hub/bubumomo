import type { Metadata } from 'next';
import { PageIcon } from '@/components/page-icon';
import Link from 'next/link';
import { BookOpenCheck, ExternalLink, HeartHandshake, Landmark, MessageCircleQuestion, Phone, ShieldCheck } from 'lucide-react';
import { connection } from 'next/server';
import { WelfareCatalog } from '@/components/welfare-catalog';
import { bokjiro, brandName, familyReturnLaw, fosterFaq, officialGuide, supportPhone, supportTel } from '@/lib/content';
import { welfareConfigured } from '@/lib/welfare';

export const metadata: Metadata = { title: '가정위탁 안내' };

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer">{children} <ExternalLink size={15} /><span className="sr-only"> (새 창)</span></a>;
}

export default async function AboutPage() {
  await connection();

  return (
    <div className="container inner-page">
      <header className="page-heading">
        <h1><PageIcon page="about" />가정위탁 알아보기</h1>
        <p>가정위탁을 처음 알아보는 분과 이미 아이를 돌보고 있는 가족을 위한 안내예요.</p>
      </header>
      <div className="about-grid">
        <section className="about-panel about-intro">
          <h2><HeartHandshake size={22} /> 가정위탁은 어떤 제도인가요?</h2>
          <p>가정위탁은 여러 사정으로 원래 가정에서 지내기 어려운 아이를, 일정 기간 다른 가정에서 안전하게 보호하고 돌보는 제도예요.</p>
          <div className="about-key">
            <strong>가정위탁은 ‘입양 전 단계’가 아니에요.</strong>
            <p>가정위탁의 목표는 아이가 원래 가정(원가정)으로 안전하게 돌아가는 것이에요. 위탁가정은 아이가 돌아갈 수 있을 때까지 곁에서 돌보는 가정이에요.</p>
          </div>
          <div className="about-compare" role="table" aria-label="가정위탁과 입양 비교">
            <div role="row" className="about-compare-head"><span role="columnheader"></span><span role="columnheader">가정위탁</span><span role="columnheader">입양</span></div>
            <div role="row"><span role="rowheader">목표</span><span role="cell">원가정으로 돌아가기</span><span role="cell">새로운 가족 되기</span></div>
            <div role="row"><span role="rowheader">법적 관계</span><span role="cell">친부모와의 관계가 그대로예요</span><span role="cell">법적인 부모·자녀가 돼요</span></div>
            <div role="row"><span role="rowheader">기간</span><span role="cell">보호가 필요한 동안</span><span role="cell">평생</span></div>
          </div>
          <dl>
            <dt>아이의 가정 복귀는 어떻게 결정하나요?</dt><dd>친권자나 후견인 등이 관할 지방자치단체에 가정 복귀를 신청할 수 있어요. 지자체는 관계 기관 등의 의견을 듣고, 복귀가 아이의 복리에 맞는지 살펴 결정해요.</dd>
            <dt>위탁가정이 수급자가 아니어도 아이는 지원을 받나요?</dt><dd>네. 위탁아동은 위탁가정과 따로, 아이 혼자 기초생활수급자로 지정돼요. 그래서 위탁가정의 소득과 관계없이 아이 몫의 생계·의료·교육 급여를 받아요. 수급자에게 주어지는 다른 혜택은 주민센터에 문의해 보세요.</dd>
            <dt>가정위탁에는 어떤 유형이 있나요?</dt><dd>아이의 보호 필요와 상황에 따라 일시가정위탁, 전문가정위탁, 일반가정위탁으로 나뉘어요.</dd>
            <dt>어디에 신청할 수 있나요?</dt><dd>가정위탁을 희망한다면 지역 가정위탁지원센터 또는 시·군·구(읍·면·동)에 문의해 보세요.</dd>
          </dl>
          <ul className="about-links"><li><External href={officialGuide}>아동권리보장원 가정위탁 안내 및 절차</External></li><li><External href={fosterFaq}>아동권리보장원 자주 하는 질문</External></li><li><External href={familyReturnLaw}>아동복지법 제16조 · 가정 복귀</External></li></ul>
        </section>
        <section className="about-panel about-contact" id="support">
          <h2><Phone size={21} /> 담당 기관에 연락하기</h2>
          <p>신청 서류, 지역별 지원, 개별 사례는 관할 기관에 확인해 주세요.</p>
          <a className="button primary" href={supportTel}><Phone size={18} /> 가정위탁 상담 {supportPhone}</a>
          <ul className="about-links"><li><Link href="/centers">지역 가정위탁지원센터 찾기</Link></li></ul>
        </section>
        <section className="about-panel about-transition" id="changes" aria-labelledby="care-transition-title">
          <h2 id="care-transition-title"><MessageCircleQuestion size={22} aria-hidden="true" /> 아이의 생활이 달라질 때</h2>
          <p>생활에 변화가 생길 때, 담당 가정위탁지원센터에 이렇게 물어보세요.</p>
          <div className="transition-questions">
            <div>
              <h3>원가정으로 돌아갈 때</h3>
              <ul>
                <li>아이에게 누가, 언제, 어떤 말로 알려주면 좋을까요?</li>
                <li>아이가 걱정하거나 궁금해하는 점은 어떻게 듣고, 복귀 준비에 전하면 좋을까요?</li>
              </ul>
            </div>
            <div>
              <h3>다른 위탁가정이나 시설로 옮기게 될 때</h3>
              <ul>
                <li>새로 지낼 곳과 만날 사람을 아이에게 어떻게 소개하면 좋을까요?</li>
                <li>아이에게 익숙한 일과와 돌봄에 필요한 정보는 누구에게, 어떻게 전하면 좋을까요?</li>
              </ul>
            </div>
          </div>
          <a href="#support" className="text-link">담당 기관 연락처 보기</a>
        </section>
        <section className="about-panel">
          <h2><Landmark size={22} /> 공식 복지서비스 찾아보기</h2>
          <p>사업별 지원 대상, 신청 방법, 문의처는 공식 상세 페이지에서 확인할 수 있어요.</p>
          {welfareConfigured() && <WelfareCatalog />}
          <ul className="about-links"><li><External href={bokjiro}>복지로 서비스 검색</External></li><li><External href="https://www.data.go.kr/data/15090532/openapi.do">공공데이터포털 중앙부처 복지서비스</External></li><li><External href="https://www.data.go.kr/data/15108347/openapi.do">공공데이터포털 지자체 복지서비스</External></li></ul>
        </section>
        <section className="about-panel" id="service">
          <h2><ShieldCheck size={22} /> {brandName} 서비스 안내</h2>
          <p>가정위탁을 준비할 때와 아이와 함께 지내는 동안 참고하실 수 있도록 제도와 돌봄 정보를 모았습니다. 아이가 원가정으로 돌아간 뒤에도 함께한 시간이 아이에게 따뜻한 기억으로 남기를 바랍니다. 위탁가정은 그 아이의 앞날을 계속 응원하고 축복할 수 있다고 믿습니다.</p>
          <p>정책 안내에는 확인한 공식 자료를 함께 표시합니다. 개별 사례는 담당 기관에 확인해 주세요.</p>
          <p>정책 질문에는 아동의 이름이나 개인적인 사정을 입력하지 말아 주세요. AI 기능을 사용할 때 입력한 질문은 답변 생성을 위해 외부 AI 서비스에서 처리됩니다. 정책 질문과 답변은 앱의 데이터베이스에 저장하지 않습니다.</p>
          <Link className="button outline" href="/ask"><BookOpenCheck size={18} /> 공식 자료로 질문하기</Link>
        </section>
      </div>
    </div>
  );
}
