import { emptyJournalProfile, type JournalEntry, type JournalProfile, type PastChild } from './journal';

type Store = 'settings' | 'entries';
const pageDays = 10;

function openJournal() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('bubumomo-journal', 2);
    request.onupgradeneeded = ({ oldVersion }) => {
      if (oldVersion === 0) {
        request.result.createObjectStore('settings');
        request.result.createObjectStore('entries', { keyPath: 'id' });
      }
      if (oldVersion < 2) request.transaction!.objectStore('entries').createIndex('recordDate', 'date');
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

async function runJournalTransaction<T>(store: Store, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const database = await openJournal();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(store, mode);
      const request = action(transaction.objectStore(store));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error || request.error || new Error('저장소 작업이 중단됐어요.'));
      transaction.onerror = () => reject(transaction.error || request.error || new Error('저장소에 접근할 수 없어요.'));
    });
  } finally {
    database.close();
  }
}

export async function loadJournal() {
  const [profile, past, months, page] = await Promise.all([
    runJournalTransaction<JournalProfile | undefined>('settings', 'readonly', (store) => store.get('profile')),
    loadPastChildren(),
    loadJournalMonths(),
    loadJournalPage(),
  ]);
  return { profile: profile || emptyJournalProfile, past, months, page };
}

async function readJournalDates<T>(read: (index: IDBIndex, finish: (value: T) => void) => void): Promise<T> {
  const database = await openJournal();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction('entries', 'readonly');
      transaction.onabort = () => reject(transaction.error || new Error('기록을 불러올 수 없어요.'));
      transaction.onerror = () => reject(transaction.error || new Error('기록을 불러올 수 없어요.'));
      read(transaction.objectStore('entries').index('recordDate'), resolve);
    });
  } finally {
    database.close();
  }
}

export function loadJournalMonths() {
  return readJournalDates<string[]>((index, finish) => {
    const months: string[] = [];
    const request = index.openKeyCursor(undefined, 'prevunique');
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) { finish(months); return; }
      const month = String(cursor.key).slice(0, 7);
      months.push(month);
      cursor.continue(`${month}-00`);
    };
  });
}

export type JournalPage = { entries: JournalEntry[]; nextBefore: string | null };

export function loadJournalPage(month = '', before?: string) {
  const lower = `${month}-01`;
  if (month && before && before <= lower) return Promise.resolve<JournalPage>({ entries: [], nextBefore: null });
  const range = month ? IDBKeyRange.bound(lower, before || `${month}-32`, false, true)
    : before ? IDBKeyRange.upperBound(before, true) : undefined;

  return readJournalDates<JournalPage>((index, finish) => {
    const entries: JournalEntry[] = [];
    let lastDay = '';
    let days = 0;
    const request = index.openCursor(range, 'prev');
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) { finish({ entries, nextBefore: null }); return; }
      const day = String(cursor.key);
      if (day !== lastDay) {
        if (days === pageDays) { finish({ entries, nextBefore: lastDay }); return; }
        days += 1;
        lastDay = day;
      }
      entries.push(cursor.value as JournalEntry);
      cursor.continue();
    };
  });
}

/** Asks the browser not to clear this site's data when the phone runs low on space. Browsers may decline; saving still works. */
function keepStorage() {
  try { void navigator.storage?.persist?.().catch(() => false); } catch { /* not supported */ }
}

export function saveJournalProfile(profile: JournalProfile) {
  keepStorage();
  return runJournalTransaction('settings', 'readwrite', (store) => store.put(profile, 'profile'));
}

export async function loadPastChildren() {
  return await runJournalTransaction<PastChild[] | undefined>('settings', 'readonly', (store) => store.get('past')) || [];
}

/** Ends the current placement: the child moves to the list of earlier children and the profile is cleared for the next child. */
export async function farewellChild(profile: JournalProfile, left: string) {
  const past = [{ ...profile, left }, ...await loadPastChildren()];
  const database = await openJournal();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('settings', 'readwrite');
      transaction.objectStore('settings').put(past, 'past');
      transaction.objectStore('settings').put(emptyJournalProfile, 'profile');
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error || new Error('저장소 작업이 중단됐어요.'));
    });
  } finally {
    database.close();
  }
  return past;
}
export const saveJournalEntry = (entry: JournalEntry) => (keepStorage(), runJournalTransaction('entries', 'readwrite', (store) => store.put(entry)));
export const removeJournalEntry = (id: string) => runJournalTransaction('entries', 'readwrite', (store) => store.delete(id));

export async function prepareJournalPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('사진 파일을 골라 주세요.');
  if (file.size > 25 * 1024 * 1024) throw new Error('25MB 이하의 사진을 골라 주세요.');

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('사진을 준비할 수 없어요.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => {
      canvas.toBlob((photo) => photo ? resolve(photo) : reject(new Error('사진을 준비할 수 없어요.')), 'image/jpeg', 0.86);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function loadJournalProfile() {
  return await runJournalTransaction<JournalProfile | undefined>('settings', 'readonly', (store) => store.get('profile')) || emptyJournalProfile;
}
