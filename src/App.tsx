import { useEffect, useRef, useState } from "react";
import {
  Activity,
  Eye,
  FileAudio,
  FileImage,
  FileText,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Paperclip,
  Send,
  Shield,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  AnalyzeRequest,
  InputAttachment,
  VerifiedActionPlan,
  VulnerabilityFlag,
} from "../shared/types";
import { DEMO_SCENARIOS } from "./data/scenarios";
import { blobToAudioAttachment, prepareAttachment } from "./utils/mediaHelpers";
import { ActionPlanView } from "./components/ActionPlanView";

interface HealthStatus {
  status: string;
  geminiConfigured: boolean;
  model: string;
}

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

const VULNERABILITY_OPTIONS: { id: VulnerabilityFlag; label: string }[] = [
  { id: "elderly", label: "Elderly (60+)" },
  { id: "infant_child", label: "Infant / Child" },
  { id: "pregnant", label: "Pregnant" },
  { id: "chronic_illness", label: "Chronic Illness" },
  { id: "mobility_impaired", label: "Mobility Impaired" },
  { id: "alone", label: "Person is Alone" },
];

const LANGUAGES = ["English", "Hindi", "Bengali", "Tamil", "Telugu", "Marathi"];

export function App() {
  const [rawText, setRawText] = useState("");
  const [location, setLocation] = useState("");
  const [vulnerabilities, setVulnerabilities] = useState<VulnerabilityFlag[]>([]);
  const [preferredLanguage, setPreferredLanguage] = useState("English");
  const [attachments, setAttachments] = useState<InputAttachment[]>([]);
  const [highContrast, setHighContrast] = useState(false);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [plan, setPlan] = useState<VerifiedActionPlan | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isDictating, setIsDictating] = useState(false);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const speechRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle("high-contrast", highContrast);
  }, [highContrast]);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: HealthStatus | null) => {
        if (data) setHealth(data);
      })
      .catch(() => {
        setHealth(null);
      });
  }, []);

  const toggleVulnerability = (flag: VulnerabilityFlag) => {
    setVulnerabilities((prev) =>
      prev.includes(flag) ? prev.filter((item) => item !== flag) : [...prev, flag]
    );
  };

  const handleLoadScenario = (scenarioId: string) => {
    const scenario = DEMO_SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) return;
    setRawText(scenario.rawText);
    setLocation(scenario.location);
    setVulnerabilities(scenario.vulnerabilities);
    setErrorMsg(null);
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);

    const remainingSlots = 4 - attachments.length;
    if (remainingSlots <= 0) {
      setErrorMsg("Maximum 4 attachments allowed per triage request.");
      return;
    }

    const next: InputAttachment[] = [];
    for (const file of Array.from(files).slice(0, remainingSlots)) {
      try {
        const prepared = await prepareAttachment(file);
        next.push(prepared);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to load attachment.");
      }
    }
    if (next.length > 0) {
      setAttachments((prev) => [...prev, ...next]);
    }
  };

  const handleToggleDictation = () => {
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
      setErrorMsg(
        "Live speech-to-text is unavailable in this browser. Use 'Record Voice Clip' or type/paste text."
      );
      return;
    }

    const recognition = new SpeechCtor();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = preferredLanguage === "Hindi" ? "hi-IN" : "en-IN";

    recognition.onresult = (event) => {
      const transcripts: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result && result[0]) {
          transcripts.push(result[0].transcript);
        }
      }
      const combined = transcripts.join(" ").trim();
      if (combined) {
        setRawText((prev) => (prev ? `${prev}\n${combined}` : combined));
      }
    };
    recognition.onerror = () => setIsDictating(false);
    recognition.onend = () => setIsDictating(false);

    speechRef.current = recognition;
    setErrorMsg(null);
    setIsDictating(true);
    recognition.start();
  };

  const handleToggleAudioClip = async () => {
    if (isRecordingAudio) {
      mediaRecorderRef.current?.stop();
      setIsRecordingAudio(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg("Microphone recording is not supported in this browser.");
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
        if (blob.size > 0 && attachments.length < 4) {
          const att = await blobToAudioAttachment(
            blob,
            `voice-sos-${new Date().toISOString().slice(11, 19).replace(/:/g, "-")}.webm`
          );
          setAttachments((prev) => [...prev, att]);
        }
      };

      mediaRecorderRef.current = recorder;
      setErrorMsg(null);
      setIsRecordingAudio(true);
      recorder.start();
    } catch {
      setErrorMsg("Microphone permission denied or unavailable.");
    }
  };

  const runAnalysis = async (overrideText?: string) => {
    const textToSend = overrideText !== undefined ? overrideText : rawText;
    if (!textToSend.trim() && attachments.length === 0) {
      setErrorMsg("Enter messy text/voice notes or attach a photo/audio/PDF first.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    const payload: AnalyzeRequest = {
      rawText: textToSend,
      location: location.trim() || undefined,
      vulnerabilities,
      attachments,
      preferredLanguage,
    };

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Analysis failed.");
      }
      setPlan(data as VerifiedActionPlan);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not reach triage server.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefine = (question: string, answer: string) => {
    const updated = `${rawText}\n[Clarification - ${question}]: ${answer}`.trim();
    setRawText(updated);
    void runAnalysis(updated);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <a href="#main-content" className="skip-link">
        Skip to triage workspace
      </a>

      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-400">
              <Shield className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                AegisBridge
              </h1>
              <p className="text-xs text-slate-400">
                Societal Benefit • Messy Real-World Inputs → Verified Life-Saving Actions
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                health?.geminiConfigured
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-200"
              }`}
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              {health?.geminiConfigured
                ? `Gemini Active (${health.model})`
                : "Local Verification Mode (Add GEMINI_API_KEY in .env for Live Vision/Audio)"}
            </span>

            <button
              type="button"
              onClick={() => setHighContrast((v) => !v)}
              aria-pressed={highContrast}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              {highContrast ? "Standard Contrast" : "High Contrast"}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
        {/* Quick Judge Demo Scenarios */}
        <section aria-label="Quick Sample Scenarios" className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            Try a Real-World Messy Scenario
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {DEMO_SCENARIOS.map((scenario) => (
              <button
                key={scenario.id}
                type="button"
                onClick={() => handleLoadScenario(scenario.id)}
                className="group rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-left transition hover:border-sky-500/60 hover:bg-slate-900"
              >
                <span className="inline-block rounded-md bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                  {scenario.badge}
                </span>
                <p className="mt-1.5 text-sm font-semibold text-white group-hover:text-sky-200">
                  {scenario.label}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Main Workspace Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Messy Multimodal Intake */}
          <section
            aria-label="Messy Real-World Input Panel"
            className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4 h-fit"
          >
            <div>
              <h2 className="text-base font-bold text-white">
                1. Drop Any Messy Input
              </h2>
              <p className="text-xs text-slate-400">
                Paste symptoms, WhatsApp forwards, weather/traffic alerts, record voice, or upload prescription & hazard photos.
              </p>
            </div>

            <div>
              <label htmlFor="messy-input" className="sr-only">
                Messy text, symptoms, alerts, or voice transcript
              </label>
              <textarea
                id="messy-input"
                rows={6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    void runAnalysis();
                  }
                }}
                placeholder="Example: Dad 68 diabetic, chest pain + sweating since 20 mins... OR IMD flood red alert, ground floor water rising..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-sm text-white placeholder-slate-500"
              />
            </div>

            {/* Voice & Media Buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleToggleDictation}
                aria-pressed={isDictating}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  isDictating
                    ? "border-rose-500 bg-rose-500/20 text-rose-200"
                    : "border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800"
                }`}
              >
                {isDictating ? (
                  <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isDictating ? "Stop Dictation" : "Voice Dictation"}
              </button>

              <button
                type="button"
                onClick={handleToggleAudioClip}
                aria-pressed={isRecordingAudio}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  isRecordingAudio
                    ? "border-rose-500 bg-rose-500/20 text-rose-200"
                    : "border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800"
                }`}
              >
                <FileAudio className="h-3.5 w-3.5" aria-hidden="true" />
                {isRecordingAudio ? "Stop Recording" : "Record Voice Clip"}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Photo / Audio / PDF
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,audio/*,application/pdf"
                onChange={(e) => void handleFilesSelected(e.target.files)}
                className="hidden"
                aria-label="Upload prescription photos, hazard photos, audio clips, or PDFs"
              />
            </div>

            {/* Attachment Pills */}
            {attachments.length > 0 && (
              <ul className="space-y-1.5" aria-label="Attached files">
                {attachments.map((att, idx) => (
                  <li
                    key={`${att.name}-${idx}`}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs"
                  >
                    <span className="flex items-center gap-2 truncate text-slate-200">
                      {att.mimeType.startsWith("image/") ? (
                        <FileImage className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                      ) : att.mimeType.startsWith("audio/") ? (
                        <FileAudio className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      ) : (
                        <FileText className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      )}
                      <span className="truncate">{att.name}</span>
                      <span className="text-slate-500">({att.mimeType})</span>
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${att.name}`}
                      onClick={() =>
                        setAttachments((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Location & Language */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="location-input"
                  className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-300"
                >
                  <MapPin className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  Location / Landmark
                </label>
                <input
                  id="location-input"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City, area, or landmark"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500"
                />
              </div>

              <div>
                <label
                  htmlFor="language-select"
                  className="mb-1 block text-xs font-semibold text-slate-300"
                >
                  Output Language
                </label>
                <select
                  id="language-select"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Vulnerability Context Chips */}
            <fieldset className="space-y-1.5">
              <legend className="text-xs font-semibold text-slate-300">
                Vulnerable Context (Elevates Triage Priority)
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {VULNERABILITY_OPTIONS.map((opt) => {
                  const active = vulnerabilities.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleVulnerability(opt.id)}
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? "border-amber-400 bg-amber-500/20 text-amber-200"
                          : "border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/60 bg-rose-950/60 p-3 text-xs text-rose-200"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              disabled={isLoading}
              onClick={() => void runAnalysis()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-sky-400 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Converting to Verified Actions...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Convert to Verified Action Plan (Ctrl+Enter)
                </>
              )}
            </button>
          </section>

          {/* Right: Structured Output Panel */}
          <div className="lg:col-span-7">
            {plan ? (
              <ActionPlanView plan={plan} onRefineWithAnswer={handleRefine} />
            ) : (
              <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
                <Paperclip className="mb-3 h-10 w-10 text-slate-600" aria-hidden="true" />
                <h2 className="text-lg font-bold text-slate-200">
                  Ready to Bridge Messy Context into Life-Saving Actions
                </h2>
                <p className="mt-2 max-w-md text-sm text-slate-400">
                  Pick a sample scenario above or enter real-world symptoms, flood alerts, prescription photos, or voice notes on the left.
                </p>
                <div className="mt-5 grid max-w-lg grid-cols-1 gap-2 text-left text-xs text-slate-400 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <span className="font-semibold text-sky-300">1. Multimodal Parsing</span>
                    <p className="mt-0.5">Extracts facts from text, photos, PDFs & audio via strict JSON schema.</p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <span className="font-semibold text-emerald-300">2. Deterministic Guardrails</span>
                    <p className="mt-0.5">Never downgrades critical red flags and attaches verified helplines.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
