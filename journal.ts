export type JournalProfile = { nickname: string; arrival: string; birthday: string };
export type JournalEntry = { id: string; date: string; note: string; photo: Blob | null; createdAt: number };

export const emptyJournalProfile: JournalProfile = { nickname: '', arrival: '', birthday: '' };
export const noteLimit = 180;
const dayLength = 86_400_000;

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function utcDate(key: string) {
  return new Date(`${key}T00:00:00.000Z`);
}

export function daysBetween(start: string, end: string) {
  return Math.round((utcDate(end).getTime() - utcDate(start).getTime()) / dayLength);
}

export function dateLabel(key: string) {
  return new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', timeZone: 'UTC' }).format(utcDate(key));
}

export function monthLabel(key: string) {
  return new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(utcDate(`${key}-01`));
}

export function journalMilestones(arrival: string) {
  const start = utcDate(arrival);
  const week = new Date(start);
  week.setUTCDate(week.getUTCDate() + 7);

  const month = new Date(start);
  month.setUTCDate(1);
  month.setUTCMonth(month.getUTCMonth() + 1);
  const lastDay = new Date(month);
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);
  month.setUTCDate(Math.min(start.getUTCDate(), lastDay.getUTCDate()));

  return [
    { label: '우리 집에 온 지 일주일', date: week.toISOString().slice(0, 10) },
    { label: '우리 집에 온 지 한 달', date: month.toISOString().slice(0, 10) },
  ];
}

export function groupJournalEntries(entries: JournalEntry[]) {
  const days = new Map<string, JournalEntry[]>();
  const sorted = [...entries].sort((left, right) => right.date.localeCompare(left.date) || right.createdAt - left.createdAt);
  for (const entry of sorted) {
    const group = days.get(entry.date);
    if (group) group.push(entry);
    else days.set(entry.date, [entry]);
  }
  return [...days];
}
