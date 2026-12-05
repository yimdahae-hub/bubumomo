'use client';

import { useEffect, useRef } from 'react';

export function JournalPhoto({ photo, alt, preview = false }: { photo: Blob; alt: string; preview?: boolean }) {
  const element = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = element.current;
    if (!image) return;
    const url = URL.createObjectURL(photo);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  // eslint-disable-next-line @next/next/no-img-element -- IndexedDB photos are read through local blob URLs.
  return <img ref={element} className={preview ? 'journal-photo-preview' : 'journal-photo'} alt={alt} loading={preview ? 'eager' : 'lazy'} />;
}
