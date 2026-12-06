'use client';

import { useEffect, useState } from 'react';
import { AArrowUp } from 'lucide-react';

const sizes = ['normal', 'large', 'xlarge'] as const;
const names = { normal: '보통', large: '크게', xlarge: '아주 크게' };
const key = 'bubumomo-text';

/** Lets a carer enlarge every text in the app at once. The choice stays on the device. */
export function TextSize() {
  const [size, setSize] = useState<(typeof sizes)[number]>('normal');

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(key); } catch { /* storage unavailable */ }
    const initial = sizes.find((name) => name === saved);
    if (initial && initial !== 'normal') Promise.resolve().then(() => { document.documentElement.dataset.text = initial; setSize(initial); });
  }, []);

  function next() {
    const chosen = sizes[(sizes.indexOf(size) + 1) % sizes.length];
    document.documentElement.dataset.text = chosen;
    try { localStorage.setItem(key, chosen); } catch { /* keep for this visit */ }
    setSize(chosen);
  }

  return <button type="button" className="topbar-text" onClick={next} aria-label={`글자 크기 바꾸기. 지금은 ${names[size]}`}><AArrowUp size={19} aria-hidden="true" /> {size === 'xlarge' ? names[size] : `글자 ${names[size]}`}</button>;
}
