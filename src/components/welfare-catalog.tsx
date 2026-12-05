'use client';

import { useState } from 'react';
import { ExternalLink, Landmark } from 'lucide-react';
import type { WelfareItem } from '@/lib/content';

export function WelfareCatalog() {
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<WelfareItem[]>();
  const [message, setMessage] = useState('');

  async function load() {
    if (loading) return;
    setLoading(true);
    setMessage('');
    try {
      const response = await fetch('/api/welfare');
      if (!response.ok) throw new Error('catalog unavailable');
      const { items: result } = await response.json() as { items: WelfareItem[] };
      setItems(result);
      if (!result.length) setMessage('가정위탁 관련 결과가 없어요. 복지로에서 직접 찾아보세요.');
    } catch {
      setItems(undefined);
      setMessage('목록을 불러오지 못했어요. 아래 복지로 링크에서 확인해 주세요.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {!items && <button type="button" className="button outline" disabled={loading} onClick={load}><Landmark size={18} /> {loading ? '목록을 불러오고 있어요' : '중앙부처 복지서비스 불러오기'}</button>}
      {message && <p role="status">{message}</p>}
      {items && items.length > 0 && <ul className="about-links">{items.map((item) => <li key={item.id}><a href={item.url} target="_blank" rel="noreferrer">{item.title} <ExternalLink size={15} /><span className="sr-only"> (새 창)</span></a>{item.description && <p>{item.description}</p>}</li>)}</ul>}
    </div>
  );
}
