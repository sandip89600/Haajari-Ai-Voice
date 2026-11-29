import { useCallback, useEffect, useRef, useState } from 'react';

function getRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function useSpeechRecognition({ lang = 'hi-IN', onFinalResult } = {}) {
  const RecognitionCtor = getRecognitionCtor();
  const isSupported = Boolean(RecognitionCtor);

  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [errorCode, setErrorCode] = useState(null);

  const recognitionRef = useRef(null);
  const onFinalRef = useRef(onFinalResult);
  onFinalRef.current = onFinalResult;

  const stop = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors when already stopped
      }
    }
    setIsListening(false);
  }, []);

  const abort = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, []);

  const start = useCallback(
    (overrideLang) => {
      if (!RecognitionCtor) {
        setErrorCode('unsupported');
        return false;
      }

      // Prevent overlapping sessions
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }

      // Stop any active TTS before listening
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }

      setErrorCode(null);
      setInterimTranscript('');

      const recognition = new RecognitionCtor();
      recognition.lang = overrideLang || lang;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalText += piece;
          } else {
            interim += piece;
          }
        }
        setInterimTranscript(interim.trim());
        if (finalText.trim()) {
          const cleaned = finalText.trim();
          setFinalTranscript(cleaned);
          setInterimTranscript('');
          if (onFinalRef.current) {
            onFinalRef.current(cleaned);
          }
        }
      };

      recognition.onerror = (event) => {
        const code = event.error || 'unknown';
        setErrorCode(code);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
        return true;
      } catch {
        setErrorCode('start_failed');
        setIsListening(false);
        return false;
      }
    },
    [RecognitionCtor, lang]
  );

  // Stop recognition on unmount / navigation
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    finalTranscript,
    errorCode,
    setFinalTranscript,
    setErrorCode,
    start,
    stop,
    abort,
  };
}
