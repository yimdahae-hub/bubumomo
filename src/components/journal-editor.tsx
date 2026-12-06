'use client';

import { Camera, ImagePlus, Pencil, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { noteLimit, type JournalEntry } from '@/lib/journal';
import { prepareJournalPhoto } from '@/lib/journal-storage';
import { JournalPhoto } from './journal-photo';

type Props = {
  entry?: JournalEntry;
  initialDate: string;
  initialNote?: string;
  today: string;
  onCancel: () => void;
  onSave: (entry: JournalEntry) => Promise<void>;
};

export function JournalEditor({ entry, initialDate, initialNote, today, onCancel, onSave }: Props) {
  const [note, setNote] = useState(entry?.note || initialNote || '');
  const [photo, setPhoto] = useState(entry?.photo || null);
  const [saving, setSaving] = useState(false);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [error, setError] = useState('');
  const noteField = useRef<HTMLTextAreaElement>(null);
  const libraryField = useRef<HTMLInputElement>(null);
  const cameraField = useRef<HTMLInputElement>(null);
  const busy = saving || preparingPhoto;

  useEffect(() => { noteField.current?.focus(); }, []);

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setError('');
    setPreparingPhoto(true);
    try {
      setPhoto(await prepareJournalPhoto(file));
    } catch (cause) {
      setError(cause instanceof Error && /[가-힣]/u.test(cause.message) ? cause.message : '사진을 열 수 없어요. JPG나 PNG 파일을 골라 주세요.');
    } finally {
      setPreparingPhoto(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const date = String(new FormData(event.currentTarget).get('date') || '');
    if (busy || !date || date > today || (!note.trim() && !photo)) return;
    setError('');
    setSaving(true);
    try {
      await onSave({ id: entry?.id || (typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`), createdAt: entry?.createdAt || Date.now(), date, note: note.trim(), photo });
    } catch (cause) {
      setError(`기록을 저장하지 못했어요. 다시 시도해 주세요.${cause instanceof Error && cause.name ? ` (오류: ${cause.name})` : ''}`);
      setSaving(false);
    }
  }

  return (
    <form className="form-panel journal-editor" aria-labelledby="journal-editor-title" aria-busy={busy} onSubmit={submit}>
      <div className="panel-heading"><h2 id="journal-editor-title"><Pencil size={19} aria-hidden="true" /> {entry ? '기록 수정하기' : '한 줄 남기기'}</h2></div>
      <label className="journal-field journal-date"><span>기록 날짜</span><input type="date" name="date" required max={today} defaultValue={entry?.date || initialDate} /></label>
      <label className="journal-field" htmlFor="journal-note"><span className="label-row"><span>오늘의 한 줄</span><small>{note.length}/{noteLimit}</small></span></label>
      <textarea id="journal-note" ref={noteField} value={note} maxLength={noteLimit} rows={3} onChange={(event) => setNote(event.target.value)} placeholder="함께 웃었던 일, 오늘 처음 해 본 일…" />
      {photo && <div className="journal-attachment"><JournalPhoto photo={photo} alt="저장할 사진 미리보기" preview /><button type="button" className="text-link" disabled={busy} onClick={() => setPhoto(null)}><X size={15} aria-hidden="true" /> 사진 지우기</button></div>}
      <input hidden type="file" ref={cameraField} accept="image/*" capture="environment" onChange={choosePhoto} />
      <input hidden type="file" ref={libraryField} accept="image/*" onChange={choosePhoto} />
      <div className="journal-photo-actions">
        <button type="button" className="button outline" disabled={busy} onClick={() => cameraField.current?.click()}><Camera size={18} aria-hidden="true" /> 사진 찍기</button>
        <button type="button" className="button outline" disabled={busy} onClick={() => libraryField.current?.click()}><ImagePlus size={18} aria-hidden="true" /> {photo ? '사진 바꾸기' : '사진 고르기'}</button>
        <span className="journal-hint">사진 한 장 · 선택</span>
      </div>
      {preparingPhoto && <p className="journal-hint" role="status">사진을 준비하고 있어요.</p>}
      {error && <p className="journal-error" role="alert">{error}</p>}
      <div className="journal-form-actions"><button type="button" className="button outline" disabled={busy} onClick={onCancel}>취소</button><button type="submit" className="button primary" disabled={busy || (!note.trim() && !photo)}>{saving ? '저장 중' : '기록 저장'}</button></div>
    </form>
  );
}
