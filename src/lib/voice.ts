'use client';

import { useEffect, useRef, useState } from 'react';

type Recognition = { lang: string; interimResults: boolean; onresult: (event: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void };
type Source = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

/** Speaking is easier than typing for many carers. Offered only where the browser can turn speech into text. */
export function useVoice(onText: (text: string) => void) {
  const [canListen, setCanListen] = useState(false);
  const [listening, setListening] = useState(false);
  const active = useRef<{ recognition: Recognition; timer: number }>(undefined);
  useEffect(() => { Promise.resolve().then(() => setCanListen('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)); }, []);

  function listen() {
    const source = window as unknown as Source;
    const Recognizer = source.SpeechRecognition ?? source.webkitSpeechRecognition;
    // A second tap stops listening; whatever was heard so far is still used.
    if (active.current) { active.current.recognition.stop(); return; }
    if (!Recognizer) return;
    const recognition = new Recognizer();
    recognition.lang = 'ko-KR';
    recognition.interimResults = false;
    recognition.onresult = (event) => onText(event.results[0][0].transcript);
    const finish = () => { window.clearTimeout(active.current?.timer); active.current = undefined; setListening(false); };
    recognition.onend = finish;
    recognition.onerror = finish;
    // Phones sometimes keep the microphone open in silence, so it closes by itself after a while.
    active.current = { recognition, timer: window.setTimeout(() => recognition.stop(), 15_000) };
    setListening(true);
    recognition.start();
  }

  return { canListen, listening, listen };
}
