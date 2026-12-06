import { BookOpen, HouseHeart, Landmark, MapPin, MessageSquareText, NotebookPen } from 'lucide-react';

const icons = { home: HouseHeart, ask: MessageSquareText, care: BookOpen, journal: NotebookPen, about: Landmark, centers: MapPin };

/** A small coloured badge before each page title, so every page has its own face. */
export function PageIcon({ page }: { page: keyof typeof icons }) {
  const Icon = icons[page];
  return <span className={`page-icon ${page}`}><Icon size={24} strokeWidth={1.9} aria-hidden="true" /></span>;
}
