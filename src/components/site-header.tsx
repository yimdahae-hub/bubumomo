'use client';

import Link from 'next/link';
import type { ComponentPropsWithoutRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { BookOpen, House, HouseHeart, Landmark, MessageSquareText, NotebookPen, Phone } from 'lucide-react';
import { brandName, finderName, supportPhone, supportTel } from '@/lib/content';
import { TextSize } from './text-size';

const destinations = [
  { href: '/ask', label: finderName, shortLabel: '정책·돌봄', icon: MessageSquareText },
  { href: '/care', label: '육아길잡이', icon: BookOpen },
  { href: '/journal', label: '우리의 기록', icon: NotebookPen },
  { href: '/about', label: '가정위탁 안내', shortLabel: '위탁 안내', icon: Landmark },
];

type BrowserNavigation = {
  currentEntry: { index: number } | null;
  entries: () => { index: number; url: string | null }[];
};

function HomeLink(props: Omit<ComponentPropsWithoutRef<'a'>, 'href'>) {
  // A document navigation also works when the client router is busy.
  // eslint-disable-next-line @next/next/no-html-link-for-pages
  return <a {...props} href="/#top" />;
}

function Brand({ iconOnly = false }: { iconOnly?: boolean }) {
  return (
    <HomeLink className="brand" aria-label={`${brandName} 홈`}>
      <span className="brand-icon"><HouseHeart size={23} strokeWidth={1.9} aria-hidden="true" /></span>
      {!iconOnly && <span className="wordmark">{brandName}</span>}
    </HomeLink>
  );
}

export function SiteNavigation() {
  const pathname = usePathname();

  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand"><Brand /></div>
      <nav className="app-nav" aria-label="주 메뉴">
        <HomeLink aria-current={pathname === '/' ? 'page' : undefined}>
          <House size={21} strokeWidth={1.85} aria-hidden="true" />
          <span>홈</span>
        </HomeLink>
        {destinations.map(({ href, label, shortLabel, icon: Icon }) => (
          <Link key={href} href={href} aria-label={label} aria-current={pathname === href ? 'page' : undefined}>
            <Icon size={21} strokeWidth={1.85} aria-hidden="true" />
            <span className={shortLabel ? 'nav-label-full' : undefined}>{label}</span>
            {shortLabel && <span className="nav-label-short" aria-hidden="true">{shortLabel}</span>}
          </Link>
        ))}
      </nav>
      <div className="sidebar-support">
        <span className="support-icon"><Phone size={18} aria-hidden="true" /></span>
        <div><p>가정위탁 상담</p><a href={supportTel}>{supportPhone}</a></div>
      </div>
    </aside>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const pageLabel = pathname === '/' ? '홈' : destinations.find(({ href }) => href === pathname)?.label ?? brandName;

  function goBack() {
    const navigation = (window as Window & { navigation?: BrowserNavigation }).navigation;
    const currentIndex = navigation?.currentEntry?.index;
    const previous = typeof currentIndex === 'number' ? navigation?.entries().find(({ index }) => index === currentIndex - 1) : undefined;
    if (previous?.url && new URL(previous.url).origin === window.location.origin) router.back();
    else router.replace('/');
  }

  return (
    <header className="app-topbar">
      <div className="container topbar-inner">
        <div className="topbar-leading">
          {pathname !== '/' && <button type="button" className="topbar-back" aria-label="뒤로 가기" onClick={goBack}>뒤로</button>}
          <div className="topbar-mobile-brand"><Brand iconOnly={pathname === '/'} /></div>
          <span className="topbar-location">{pageLabel}</span>
        </div>
        <div className="topbar-actions">
          <TextSize />
          <Link href="/about#support" className="topbar-support"><Phone size={17} aria-hidden="true" /> <span>상담 기관</span></Link>
        </div>
      </div>
    </header>
  );
}
