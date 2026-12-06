import type { Metadata } from 'next';
import { PageIcon } from '@/components/page-icon';
import { CareGuide } from '@/components/care-guide';
import { careCards } from '@/data/care-cards';
import { developmentStages, hasDevelopmentGuide } from '@/data/development-guides';
import { ages } from '@/lib/content';
import './care.css';

export const metadata: Metadata = { title: '육아길잡이' };

export default async function CarePage({ searchParams }: { searchParams: Promise<{ age?: string; stage?: string; card?: string }> }) {
  const { age, stage, card } = await searchParams;
  const initialAge = ages.find(({ id }) => id === (age === 'school' ? 'before-school' : age))?.id || '';
  const initialStage = hasDevelopmentGuide(initialAge) ? developmentStages[initialAge].find(({ id }) => id === stage)?.id : undefined;
  const initialCard = careCards.find(({ id, age: cardAge }) => id === card && cardAge === initialAge)?.id;

  return (
    <div className="container inner-page">
      <header className="page-heading">
        <h1><PageIcon page="care" />육아길잡이</h1>
        <p>아이의 나이에 맞춰, 일상에서 마주치는 상황과 바로 해볼 수 있는 방법을 살펴보세요.</p>
      </header>
      <CareGuide key={`${initialStage || initialAge}:${initialCard || ''}`} cards={careCards} initialAge={initialAge} initialStage={initialStage} initialCard={initialCard} />
    </div>
  );
}
