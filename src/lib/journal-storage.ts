import { emptyJournalProfile, type JournalEntry, type JournalProfile, type PastChild } from './journal';

type Store = 'settings' | 'entries';
const pageDays = 10;

function connect() {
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
    request.onblocked = () => reject(new Error('저장소가 다른 창에서 사용 중이에요.'));
    request.onsuccess = () => resolve(request.result);
  });
}

/**
 * iPhone browsers often refuse to store a Blob in IndexedDB, which made saving a record with a photo fail.
 * Photos are therefore stored as plain bytes with their type and turned back into a Blob when read.
 */
type StoredEntry = Omit<JournalEntry, 'photo'> & { photo: Blob | ArrayBuffer | null; photoType?: string };

async function toStored(entry: JournalEntry): Promise<StoredEntry> {
  return entry.photo ? { ...entry, photo: await entry.photo.arrayBuffer(), photoType: entry.photo.type || 'image/jpeg' } : { ...entry, photo: null };
}

function fromStored({ photoType, ...entry }: StoredEntry): JournalEntry {
  return { ...entry, photo: entry.photo instanceof ArrayBuffer ? new Blob([entry.photo], { type: photoType || 'image/jpeg' }) : entry.photo };
}

let created: Promise<void> | undefined;

/**
 * Several parts of a page read the journal at once. Some in-app browsers fail when connections race while the
 * database is first being created, so the first connection is made alone and the rest wait for it.
 */
async function openJournal() {
  created ??= connect().then((database) => database.close()).catch(() => new Promise<void>((resolve) => setTimeout(resolve, 400)));
  await created;
  return connect();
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
      entries.push(fromStored(cursor.value as StoredEntry));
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
export async function saveJournalEntry(entry: JournalEntry) {
  keepStorage();
  const stored = await toStored(entry);
  return runJournalTransaction('entries', 'readwrite', (store) => store.put(stored));
}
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

type Backup = { app: 'bubumomo'; version: 1; savedAt: string; profile: JournalProfile; past: PastChild[]; entries: (Omit<JournalEntry, 'photo'> & { photo: string | null })[] };

const toDataUrl = (photo: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(photo);
});

/** Everything the journal holds, photos included, as one file the carer keeps. Nothing is uploaded. */
export async function exportJournal() {
  const [profile, past, entries] = await Promise.all([
    loadJournalProfile(), loadPastChildren(),
    runJournalTransaction<StoredEntry[]>('entries', 'readonly', (store) => store.getAll()).then((stored) => stored.map(fromStored)),
  ]);
  const backup: Backup = {
    app: 'bubumomo', version: 1, savedAt: new Date().toISOString(), profile, past,
    entries: await Promise.all(entries.map(async (entry) => ({ ...entry, photo: entry.photo ? await toDataUrl(entry.photo) : null }))),
  };
  return { file: new Blob([JSON.stringify(backup)], { type: 'application/json' }), count: entries.length };
}

const text = (value: unknown, limit: number) => typeof value === 'string' ? value.slice(0, limit) : '';
const day = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(value) ? value : '';
const child = (value: Partial<JournalProfile> | undefined): JournalProfile => ({ nickname: text(value?.nickname, 24), arrival: day(value?.arrival), birthday: day(value?.birthday) });

/** Adds a backup file to this device. Records with the same id are replaced, others are kept; a child already set here is not overwritten. */
export async function importJournal(file: File) {
  if (file.size > 300 * 1024 * 1024) throw new Error('파일이 너무 커요.');
  let backup: Partial<Backup>;
  try { backup = JSON.parse(await file.text()) as Partial<Backup>; } catch { throw new Error('부부모모에서 내려받은 기록 파일이 아니에요.'); }
  if (backup.app !== 'bubumomo' || !Array.isArray(backup.entries)) throw new Error('부부모모에서 내려받은 기록 파일이 아니에요.');

  const entries: JournalEntry[] = [];
  for (const entry of backup.entries) {
    const date = day(entry?.date);
    if (!date || typeof entry.id !== 'string') continue;
    const photo = typeof entry.photo === 'string' && entry.photo.startsWith('data:image/') ? await (await fetch(entry.photo)).blob() : null;
    entries.push({ id: entry.id.slice(0, 80), date, note: text(entry.note, 180), photo, createdAt: Number(entry.createdAt) || Date.now() });
  }

  const [current, existing] = await Promise.all([loadJournalProfile(), loadPastChildren()]);
  const restored = child(backup.profile);
  const hasChild = (profile: JournalProfile) => Boolean(profile.nickname || profile.arrival || profile.birthday);
  const seen = new Set(existing.map((item) => JSON.stringify(item)));
  const past = [...existing];
  for (const item of Array.isArray(backup.past) ? backup.past : []) {
    const earlier = { ...child(item), left: day(item?.left) };
    if (earlier.left && !seen.has(JSON.stringify(earlier))) { past.push(earlier); seen.add(JSON.stringify(earlier)); }
  }

  keepStorage();
  const stored = await Promise.all(entries.map(toStored));
  const database = await openJournal();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(['settings', 'entries'], 'readwrite');
      for (const entry of stored) transaction.objectStore('entries').put(entry);
      transaction.objectStore('settings').put(past, 'past');
      if (!hasChild(current) && hasChild(restored)) transaction.objectStore('settings').put(restored, 'profile');
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error || new Error('기록을 불러오지 못했어요.'));
    });
  } finally {
    database.close();
  }
  return entries.length;
}
