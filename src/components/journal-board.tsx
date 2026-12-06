'use client';

import { PageIcon } from '@/components/page-icon';
import { CalendarDays, Download, Image as ImageIcon, LockKeyhole, Upload, MessageSquareText, NotebookPen, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { childOn, dateKey, dateLabel, emptyJournalProfile, groupJournalEntries, monthLabel, type JournalEntry, type JournalProfile, type PastChild } from '@/lib/journal';
import { exportJournal, farewellChild, importJournal, loadJournal, loadJournalMonths, loadJournalPage, removeJournalEntry, saveJournalEntry, saveJournalProfile } from '@/lib/journal-storage';
import { JournalEditor } from './journal-editor';
import { JournalPhoto } from './journal-photo';
import { JournalMilestones, JournalProfileCard, PastChildren } from './journal-profile';

type Draft = { date: string; note?: string; entry?: JournalEntry };

export function JournalBoard() {
  const [profile, setProfile] = useState<JournalProfile>(emptyJournalProfile);
  const [past, setPast] = useState<PastChild[]>([]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [months, setMonths] = useState<string[]>([]);
  const [month, setMonth] = useState('');
  const [nextBefore, setNextBefore] = useState<string | null>(null);
  const [loadingDates, setLoadingDates] = useState(false);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [loadReason, setLoadReason] = useState('');
  const [draft, setDraft] = useState<Draft>();
  const [pendingDelete, setPendingDelete] = useState<string>();
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const today = dateKey();
  const days = groupJournalEntries(entries);
  const monthOptions = month && !months.includes(month) ? [...months, month].sort().reverse() : months;

  useEffect(() => {
    let current = true;
    loadJournal().then(({ profile, past, months, page }) => {
      if (!current) return;
      setProfile(profile);
      setPast(past);
      setMonths(months);
      setEntries(page.entries);
      setNextBefore(page.nextBefore);
      setLoadState('ready');
    }, (reason: unknown) => { if (current) { setLoadReason(reason instanceof Error ? reason.name : ''); setLoadState('failed'); } });
    return () => { current = false; };
  }, []);

  async function browseDates(selected: string, before?: string) {
    setLoadingDates(true);
    setError('');
    try {
      const page = await loadJournalPage(selected, before);
      setMonth(selected);
      setNextBefore(page.nextBefore);
      setEntries((current) => before ? [...current, ...page.entries] : page.entries);
    } catch {
      setError('날짜별 기록을 불러오지 못했어요. 다시 시도해 주세요.');
    } finally {
      setLoadingDates(false);
    }
  }

  async function refreshDates(selected: string) {
    try {
      const [updatedMonths, page] = await Promise.all([loadJournalMonths(), loadJournalPage(selected)]);
      setMonths(updatedMonths);
      setMonth(selected);
      setNextBefore(page.nextBefore);
      setEntries(page.entries);
    } catch {
      setError('기록 목록을 갱신하지 못했어요. 월을 다시 선택하거나 화면을 새로고침해 주세요.');
    }
  }

  function openDraft(nextDraft: Draft) {
    setNotice('');
    setError('');
    setPendingDelete(undefined);
    setDraft(nextDraft);
  }

  async function saveProfile(nextProfile: JournalProfile) {
    await saveJournalProfile(nextProfile);
    setProfile(nextProfile);
    setNotice('아이 정보를 저장했어요.');
  }

  async function farewell(left: string) {
    setPast(await farewellChild(profile, left));
    setProfile(emptyJournalProfile);
    setNotice('기록은 그대로 남겨 두었어요. 새 위탁자녀의 아이 정보를 입력해 주세요.');
  }

  async function download() {
    setError(''); setNotice('');
    try {
      const { file, count } = await exportJournal();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = `bubumomo-기록-${today}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      setNotice(`기록 ${count.toLocaleString('ko-KR')}건을 파일로 내려받았어요. 이 파일을 잘 보관해 주세요.`);
    } catch {
      setError('기록을 내려받지 못했어요. 다시 시도해 주세요.');
    }
  }

  async function restore(file: File | undefined) {
    if (!file) return;
    setError(''); setNotice('');
    try {
      const count = await importJournal(file);
      const journal = await loadJournal();
      setProfile(journal.profile); setPast(journal.past); setMonths(journal.months); setMonth(''); setEntries(journal.page.entries); setNextBefore(journal.page.nextBefore);
      setNotice(`기록 ${count.toLocaleString('ko-KR')}건을 불러왔어요.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '기록을 불러오지 못했어요.');
    }
  }

  async function saveEntry(entry: JournalEntry) {
    await saveJournalEntry(entry);
    const entryMonth = entry.date.slice(0, 7);
    const targetMonth = (month || entry.date !== today) ? entryMonth : '';
    if (targetMonth === month) setEntries((current) => [...current.filter((item) => item.id !== entry.id), entry]);
    await refreshDates(targetMonth);
    setNotice(draft?.entry ? '기록을 수정했어요.' : '기록을 저장했어요.');
    setDraft(undefined);
  }

  async function deleteEntry(id: string) {
    setDeleting(true);
    setError('');
    setNotice('');
    try {
      await removeJournalEntry(id);
      setEntries((current) => current.filter((entry) => entry.id !== id));
      await refreshDates(month);
      setPendingDelete(undefined);
      setNotice('기록을 지웠어요.');
    } catch {
      setError('기록을 지우지 못했어요. 다시 시도해 주세요.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <header className="page-heading journal-heading">
        <div><h1><PageIcon page="journal" />우리의 기록</h1><p>오늘 함께한 순간을 한 줄이나 사진으로 남겨보세요.</p></div>
        <button type="button" className="button primary" disabled={loadState !== 'ready' || Boolean(draft) || deleting || loadingDates} onClick={() => openDraft({ date: today })}><Plus size={19} aria-hidden="true" /> 기록 남기기</button>
      </header>
      <p className="journal-local"><LockKeyhole size={16} aria-hidden="true" /> 기록과 사진은 이 휴대폰(브라우저)에만 저장돼요. 브라우저 데이터를 지우거나 다른 기기에서 열면 보이지 않아요.</p>
      {loadState === 'ready' && <div className="journal-backup">
        <button type="button" className="button outline" disabled={Boolean(draft) || deleting} onClick={download}><Download size={17} aria-hidden="true" /> 기록 내려받기</button>
        <label className="button outline"><Upload size={17} aria-hidden="true" /> 기록 불러오기<input type="file" accept="application/json,.json" className="sr-only" onChange={(event) => { void restore(event.target.files?.[0]); event.target.value = ''; }} /></label>
        <p>휴대폰을 바꾸기 전에 내려받아 두면, 새 휴대폰에서 불러올 수 있어요.</p>
      </div>}
      {loadState === 'loading' && <p className="dashboard-panel journal-loading" role="status">기록을 불러오는 중이에요.</p>}
      {loadState === 'failed' && <div className="callout journal-failed" role="alert"><p><strong>이 화면에서는 기록을 저장할 수 없어요.</strong></p><p>카카오톡이나 다른 앱 안에서 열면 저장이 막히는 경우가 있어요. 오른쪽 아래 공유 버튼에서 <strong>‘Safari로 열기’</strong>(안드로이드는 ‘다른 브라우저로 열기’)를 눌러 다시 열어 주세요. 개인정보 보호(시크릿) 모드에서도 저장되지 않아요.</p><button type="button" className="button outline" onClick={() => location.reload()}>다시 시도</button>{loadReason && <small>오류: {loadReason}</small>}</div>}
      {loadState === 'ready' && <>
        <div className="journal-overview">
          <JournalProfileCard profile={profile} today={today} onSave={saveProfile} onFarewell={farewell} />
          {profile.arrival && <JournalMilestones arrival={profile.arrival} today={today} disabled={Boolean(draft) || deleting || loadingDates} onRecord={(date, note) => openDraft({ date, note })} />}
          {past.length > 0 && <PastChildren past={past} disabled={Boolean(draft) || deleting || loadingDates} onBrowse={(selected) => browseDates(selected)} />}
        </div>
        {draft && <JournalEditor entry={draft.entry} initialDate={draft.date} initialNote={draft.note} today={today} onSave={saveEntry} onCancel={() => setDraft(undefined)} />}
        {notice && <p className="journal-notice" role="status">{notice}</p>}
        {error && <p className="journal-error" role="alert">{error}</p>}
        <section className="journal-timeline" aria-labelledby="journal-timeline-title" aria-busy={loadingDates}>
          <div className="section-heading"><h2 id="journal-timeline-title">날짜별 기록</h2><label className="journal-month"><span className="sr-only">기록 월 선택</span><select value={month} disabled={Boolean(draft) || deleting || loadingDates} onChange={(event) => browseDates(event.target.value)}><option value="">전체 기간</option>{monthOptions.map((key) => <option key={key} value={key}>{monthLabel(key)}</option>)}</select></label></div>
          {days.length === 0 ? <div className="empty-state journal-empty"><NotebookPen size={28} aria-hidden="true" /><h3>{month ? '이 달에 남긴 기록이 없어요' : '아직 남긴 기록이 없어요'}</h3><p>{month ? '다른 달을 선택해 보세요.' : '오늘 처음 해 본 일이나 같이 웃었던 일을 적어보세요.'}</p></div> : days.map(([date, dayEntries]) => (
            <section key={date} className="journal-day" aria-labelledby={`journal-day-${date}`}>
              <h3 className="journal-day-label" id={`journal-day-${date}`}><CalendarDays size={18} aria-hidden="true" /> <time dateTime={date}>{dateLabel(date)}</time>{childOn(date, profile, past) && <span className="journal-child">{childOn(date, profile, past)}</span>}</h3>
              {dayEntries.map((entry) => <article className="dashboard-panel journal-entry" key={entry.id}>
                <div className="journal-entry-main">
                  <span className={`journal-entry-icon${entry.photo ? ' is-photo' : ''}`}>{entry.photo ? <ImageIcon size={19} aria-hidden="true" /> : <MessageSquareText size={19} aria-hidden="true" />}</span>
                  <div className="journal-entry-content">{entry.note && <p>{entry.note}</p>}{entry.photo && <JournalPhoto photo={entry.photo} alt="함께한 순간 사진" />}</div>
                  <div className="journal-entry-actions">
                    <button className="text-link" type="button" disabled={Boolean(draft) || deleting || loadingDates} onClick={() => openDraft({ date: entry.date, entry })}>수정</button>
                    <button className="text-link" type="button" disabled={Boolean(draft) || deleting || loadingDates} onClick={() => setPendingDelete(entry.id)}>삭제</button>
                  </div>
                </div>
                {pendingDelete === entry.id && <div className="journal-delete"><p>이 기록을 지울까요?</p><div className="journal-form-actions"><button type="button" className="button outline" disabled={deleting} onClick={() => setPendingDelete(undefined)}>취소</button><button type="button" className="button primary" disabled={deleting} onClick={() => deleteEntry(entry.id)}>기록 삭제</button></div></div>}
              </article>)}
            </section>
          ))}
          {nextBefore && <div className="journal-more"><button type="button" className="button outline" disabled={loadingDates || Boolean(draft) || deleting} onClick={() => browseDates(month, nextBefore)}>{loadingDates ? '불러오는 중' : '이전 기록 더 보기'}</button></div>}
        </section>
      </>}
    </>
  );
}
