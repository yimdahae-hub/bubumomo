import type { ages } from '@/lib/content';

type AgeId = (typeof ages)[number]['id'];

export type ChildStage = { months: number; ageLabel: string; age: AgeId; stage?: string };

const stages: [number, AgeId, string?][] = [
  [1, 'infant', 'newborn'], [4, 'infant', '1-3'], [7, 'infant', '4-6'], [10, 'infant', '7-9'], [12, 'infant', '10-11'],
  [18, 'toddler', '12-17'], [24, 'toddler', '18-23'], [30, 'toddler', '24-29'], [36, 'toddler', '30-35'],
  [48, 'preschool', '3'], [60, 'preschool', '4'], [84, 'preschool', '5-6'], [96, 'before-school'],
];

/** Full months lived between a birthday (YYYY-MM-DD) and today. */
export function monthsSince(birthday: string, today = new Date()) {
  const [year, month, day] = birthday.split('-').map(Number);
  if (!year || !month || !day) return undefined;
  const months = (today.getFullYear() - year) * 12 + today.getMonth() + 1 - month - (today.getDate() < day ? 1 : 0);
  return months >= 0 && months < 12 * 25 ? months : undefined;
}

export function ageInWords(months: number) {
  return months < 24 ? `생후 ${months}개월` : `만 ${Math.floor(months / 12)}세`;
}

/** Which care age group and development stage a child of this many months belongs to. Older children have care cards but no stage guide. */
export function childStage(months: number): ChildStage {
  const [, age, stage] = stages.find(([until]) => months < until) ?? [0, 'school' as AgeId];
  return { months, ageLabel: ageInWords(months), age, stage };
}
