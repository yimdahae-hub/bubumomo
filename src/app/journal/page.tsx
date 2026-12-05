import type { Metadata } from 'next';
import { JournalBoard } from '@/components/journal-board';
import './journal.css';

export const metadata: Metadata = { title: '우리의 기록' };

export default function JournalPage() {
  return <div className="container inner-page journal-page"><JournalBoard /></div>;
}
