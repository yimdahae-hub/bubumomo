'use client';

import { useEffect, useState } from 'react';

type Recognition = { lang: string; interimResults: boolean; onresult: (event: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; onerror: () => void; start: () => void };
type Source = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

/** Speaking is easier than typing for many carers. Offered only where the browser can turn speech into text. */
export function useVoice(onText: (text: string) => void) {
  const [canListen, setCanListen] = useState(false);
  const [listening, setListening] = useState(false);
  useEffect(() => { Promise.resolve().then(() => setCanListen('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)); }, []);

  function listen() {
    const source = window as unknown as Source;
    const Recognizer = source.SpeechRecognition ?? source.webkitSpeechRecognition;
    if (!Recognizer || listening) return;
    const recognition = new Recognizer();
    recognition.lang = 'ko-KR';
    recognition.interimResults = false;
    recognition.onresult = (event) => onText(event.results[0][0].transcript);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    setListening(true);
    recognition.start();
  }

  return { canListen, listening, listen };
}
