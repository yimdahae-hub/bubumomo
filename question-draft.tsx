'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

type Draft = { draft: string; setDraft: (text: string) => void };
const QuestionDraft = createContext<Draft | null>(null);

export function QuestionDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState('');
  return <QuestionDraft.Provider value={{ draft, setDraft }}>{children}</QuestionDraft.Provider>;
}

export function useQuestionDraft() {
  const context = useContext(QuestionDraft);
  if (!context) throw new Error('QuestionDraftProvider is required');
  return context;
}
