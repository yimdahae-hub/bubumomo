import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader, SiteNavigation } from '@/components/site-header';
import { QuestionDraftProvider } from '@/components/question-draft';
import { brandName, officialGuide } from '@/lib/content';
import './globals.css';

export const metadata: Metadata = {
  title: { default: `${brandName} | 가정위탁 가족을 위한 길잡이`, template: `%s | ${brandName}` },
  description: `${brandName}은 지원제도와 돌봄 정보를 담은 가정위탁 가족을 위한 길잡이예요.`,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <head>
        {/* Pretendard was named in the CSS but never loaded, so phones fell back to their own font. */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>
        <a className="skip-link" href="#main-content">본문으로 건너뛰기</a>
        <div className="app-shell">
          <SiteNavigation />
          <div className="app-main">
            <SiteHeader />
            <main id="main-content" tabIndex={-1}><QuestionDraftProvider>{children}</QuestionDraftProvider></main>
            <footer className="site-footer">
              <div className="container footer-inner">
                <span>{brandName} · 가정위탁 가족을 위한 길잡이</span>
                <div className="footer-links"><Link href="/about#service">서비스 및 자료 안내</Link><a href={officialGuide} target="_blank" rel="noreferrer">공식 기관 안내<span className="sr-only"> (새 창)</span></a></div>
              </div>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
