import { useEffect, useRef, useState } from "react";
import type { InputAttachment } from "../../shared/types";
import { blobToAudioAttachment } from "../utils/mediaHelpers";

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface UseVoiceCaptureOptions {
  language: string;
  attachmentCount: number;
  onTranscript: (text: string) => void;
  onAudioRecorded: (attachment: InputAttachment) => void;
  onError: (message: string) => void;
}

/**
 * Manages browser live speech dictation and WebM audio clip capture with unmount cleanup.
 */
export function useVoiceCapture({
  language,
  attachmentCount,
  onTranscript,
  onAudioRecorded,
  onError,
}: UseVoiceCaptureOptions) {
  const [isDictating, setIsDictating] = useState(false);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);

  const speechRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      speechRef.current?.stop();
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const toggleDictation = () => {
    if (isDictating) {
      speechRef.current?.stop();
      setIsDictating(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechCtor) {
      onError("Browser speech-to-text is unavailable. Use Voice Clip or type directly.");
      return;
    }

    const recognition = new SpeechCtor();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = language === "Hindi" ? "hi-IN" : "en-IN";

    recognition.onresult = (event) => {
      const transcripts: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result && result[0]) {
          transcripts.push(result[0].transcript);
        }
      }
      const combined = transcripts.join(" ").trim();
      if (combined) onTranscript(combined);
    };
    recognition.onerror = () => setIsDictating(false);
    recognition.onend = () => setIsDictating(false);

    speechRef.current = recognition;
    setIsDictating(true);
    recognition.start();
  };

  const toggleAudioRecording = async () => {
    if (isRecordingAudio) {
      mediaRecorderRef.current?.stop();
      setIsRecordingAudio(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      onError("Microphone recording is unavailable in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, { type: "audio/webm" });
        if (blob.size > 0 && attachmentCount < 4) {
          const att = await blobToAudioAttachment(
            blob,
            `voice-${new Date().toISOString().slice(11, 19).replace(/:/g, "-")}.webm`
          );
          onAudioRecorded(att);
        }
      };

      mediaRecorderRef.current = recorder;
      setIsRecordingAudio(true);
      recorder.start();
    } catch {
      onError("Microphone access denied.");
    }
  };

  return {
    isDictating,
    isRecordingAudio,
    toggleDictation,
    toggleAudioRecording,
  };
}
