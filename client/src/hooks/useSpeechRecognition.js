import { useCallback, useEffect, useRef, useState } from 'react';

const SpeechRecognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
const isBrave = typeof navigator !== 'undefined' && Boolean(navigator.brave);

const MESSAGES = {
  'not-allowed': 'Microphone access is blocked. Click the 🔒 icon in the address bar, allow the microphone, then try again.',
  'service-not-allowed': 'Microphone access is blocked. Click the 🔒 icon in the address bar, allow the microphone, then try again.',
  'audio-capture': 'No microphone was found. Plug one in or check your sound settings.',
  'no-speech': 'Didn’t hear anything. Tap the mic and speak a little louder.',
  network: isBrave
    ? 'Brave blocks voice typing. Please use Google Chrome, or type your expenses below.'
    : 'Voice typing needs an internet connection (Chrome sends audio to Google to turn it into text). Check your connection, or type below.',
  'language-not-supported': 'This language isn’t available for voice typing. Try English.',
};

/**
 * Wraps the browser Web Speech API (works in Chrome and Edge; en-IN and hi-IN).
 * Keeps listening through short pauses until stop() is called; `transcript` updates live.
 * `onDone(text)` is called once listening ends with something heard.
 */
export function useSpeechRecognition(lang = 'en-IN', { onDone } = {}) {
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(null);
  const recRef = useRef(null);
  const finalRef = useRef('');
  const textRef = useRef('');
  const stoppedByUser = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => () => { stoppedByUser.current = true; recRef.current?.abort(); }, []);

  const start = useCallback(() => {
    if (!SpeechRecognition) {
      setError('Voice typing isn’t supported in this browser. Please use Google Chrome or Microsoft Edge, or type your expenses below.');
      return;
    }
    if (isBrave) { setError(MESSAGES.network); return; }
    recRef.current?.abort();
    setError(null);
    setTranscript('');
    finalRef.current = '';
    textRef.current = '';
    stoppedByUser.current = false;

    const rec = new SpeechRecognition();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = true; // don't stop at the first short pause
    rec.maxAlternatives = 1;

    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const piece = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalRef.current = `${finalRef.current} ${piece}`.trim();
        else interim += piece;
      }
      textRef.current = `${finalRef.current} ${interim}`.trim();
      setTranscript(textRef.current);
    };
    rec.onerror = (e) => {
      if (e.error === 'aborted') return;
      setError(MESSAGES[e.error] || `Voice typing stopped (${e.error}). Try again, or type below.`);
    };
    rec.onend = () => {
      setListening(false);
      recRef.current = null;
      const text = textRef.current.trim();
      if (text && onDoneRef.current) onDoneRef.current(text);
    };

    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError('Couldn’t start the microphone. Close other tabs using it and try again.');
    }
  }, [lang]);

  const stop = useCallback(() => { stoppedByUser.current = true; recRef.current?.stop(); }, []);

  return { supported: Boolean(SpeechRecognition) && !isBrave, transcript, setTranscript, listening, error, start, stop };
}
