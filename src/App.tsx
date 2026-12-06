import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  FileAudio,
  FileImage,
  FileText,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Moon,
  Paperclip,
  Send,
  Shield,
  Sun,
  Trash2,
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
  apiIssue?: string | null;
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
  { id: "elderly", label: "Elderly" },
  { id: "infant_child", label: "Child" },
  { id: "pregnant", label: "Pregnant" },
  { id: "chronic_illness", label: "Chronic" },
  { id: "mobility_impaired", label: "Mobility" },
  { id: "alone", label: "Alone" },
];

const LANGUAGES = ["English", "Hindi", "Bengali", "Tamil", "Telugu", "Marathi"];

export function App() {
  const [rawText, setRawText] = useState("");
  const [location, setLocation] = useState("");
  const [vulnerabilities, setVulnerabilities] = useState<VulnerabilityFlag[]>([]);
  const [preferredLanguage, setPreferredLanguage] = useState("English");
  const [attachments, setAttachments] = useState<InputAttachment[]>([]);
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("aegis_theme");
      if (saved) return saved === "dark";
    } catch {
      // ignore storage errors
    }
    return true;
  });

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [plan, setPlan] = useState<VerifiedActionPlan | null>(null);
  const [planLanguage, setPlanLanguage] = useState("English");
  const [responseMs, setResponseMs] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isDictating, setIsDictating] = useState(false);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const speechRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    try {
      localStorage.setItem("aegis_theme", isDark ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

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
    setPresetMenuOpen(false);
    setErrorMsg(null);
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);

    const remainingSlots = 4 - attachments.length;
    if (remainingSlots <= 0) {
      setErrorMsg("Maximum 4 attachments allowed.");
      return;
    }

    const next: InputAttachment[] = [];
    for (const file of Array.from(files).slice(0, remainingSlots)) {
      try {
        const prepared = await prepareAttachment(file);
        next.push(prepared);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to load file.");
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
      setErrorMsg("Browser speech-to-text is unavailable. Use Audio Clip or type directly.");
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
      setErrorMsg("Microphone recording is unavailable in this browser.");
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
            `voice-${new Date().toISOString().slice(11, 19).replace(/:/g, "-")}.webm`
          );
          setAttachments((prev) => [...prev, att]);
        }
      };

      mediaRecorderRef.current = recorder;
      setErrorMsg(null);
      setIsRecordingAudio(true);
      recorder.start();
    } catch {
      setErrorMsg("Microphone access denied.");
    }
  };

  const runAnalysis = async (overrideText?: string, overrideLang?: string) => {
    const textToSend = overrideText !== undefined ? overrideText : rawText;
    const targetLanguage = overrideLang !== undefined ? overrideLang : preferredLanguage;
    if (!textToSend.trim() && attachments.length === 0) {
      setErrorMsg("Enter text, voice input, or attach a file.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    const startedAt = performance.now();

    const payload: AnalyzeRequest = {
      rawText: textToSend,
      location: location.trim() || undefined,
      vulnerabilities,
      attachments,
      preferredLanguage: targetLanguage,
    };

    const postAnalyze = async () =>
      fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

    try {
      let response: Response;
      try {
        response = await postAnalyze();
      } catch {
        // Automatic single retry for cold-start or transient proxy hiccups
        await new Promise((r) => setTimeout(r, 1500));
        response = await postAnalyze();
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Analysis failed.");
      }
      const typedPlan = data as VerifiedActionPlan;
      setResponseMs(Math.round(performance.now() - startedAt));
      setPlanLanguage(targetLanguage);
      setPlan(typedPlan);
      fetch("/api/health")
        .then((r) => (r.ok ? r.json() : null))
        .then((h: HealthStatus | null) => {
          if (h) setHealth(h);
        })
        .catch(() => {});
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setErrorMsg(
        msg && msg !== "Failed to fetch"
          ? msg
          : "Server is waking up or unreachable. Please tap Generate Action Plan again in a few seconds."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefine = (note: string) => {
    const updated = `${rawText}\n${note}`.trim();
    setRawText(updated);
    void runAnalysis(updated);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Glass Header */}
      <header className="sticky top-0 z-30 border-b border-white/40 dark:border-white/10 bg-white/60 dark:bg-slate-950/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex items-baseline gap-2.5">
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                AegisBridge
              </h1>
              <span className="hidden sm:inline text-xs font-medium text-slate-500 dark:text-slate-400">
                Crisis &amp; Care Intelligence
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              title={
                health?.apiIssue
                  ? health.apiIssue
                  : health?.geminiConfigured
                    ? `Connected to ${health.model}`
                    : "Running deterministic safety engine"
              }
              className="glass-subcard inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.apiIssue
                    ? "bg-amber-500"
                    : health?.geminiConfigured
                      ? "bg-emerald-500"
                      : "bg-amber-500"
                }`}
              />
              {health?.apiIssue
                ? "Rule Engine (Quota)"
                : health?.geminiConfigured
                  ? "Gemini Live"
                  : "Rule Engine"}
            </span>

            <button
              type="button"
              onClick={() => setIsDark((v) => !v)}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="glass-subcard inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/80 transition"
            >
              {isDark ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6"
      >
        <div
          className={
            plan
              ? "grid gap-6 lg:grid-cols-12 items-start"
              : "mx-auto max-w-3xl pt-4 sm:pt-8"
          }
        >
          {/* Intake Glass Composer */}
          <section
            aria-label="Situation Input"
            className={`${plan ? "lg:col-span-5 lg:sticky lg:top-20" : ""} glass-panel rounded-3xl p-5 sm:p-6 space-y-4`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Situation Intake
              </h2>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPresetMenuOpen((v) => !v)}
                  className="glass-subcard inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
                >
                  Presets
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {presetMenuOpen && (
                  <div className="glass-panel absolute right-0 mt-1.5 w-64 rounded-xl p-1.5 z-20 space-y-1">
                    {DEMO_SCENARIOS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleLoadScenario(s.id)}
                        className="w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-sky-500/10 transition"
                      >
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {s.badge}
                        </div>
                        <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {s.label}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="messy-input" className="sr-only">
                Situation details
              </label>
              <textarea
                id="messy-input"
                rows={plan ? 5 : 6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    void runAnalysis();
                  }
                }}
                placeholder="Describe symptoms, paste weather/traffic alerts, or attach prescriptions, photos, or audio..."
                className="glass-subcard w-full rounded-2xl p-3.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 resize-y"
              />
            </div>

            {/* Media & Voice Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleDictation}
                aria-pressed={isDictating}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  isDictating
                    ? "bg-rose-500 text-white"
                    : "glass-subcard text-slate-700 dark:text-slate-200 hover:border-sky-400/60"
                }`}
              >
                {isDictating ? (
                  <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Mic className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                )}
                {isDictating ? "Stop" : "Dictate"}
              </button>

              <button
                type="button"
                onClick={handleToggleAudioClip}
                aria-pressed={isRecordingAudio}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  isRecordingAudio
                    ? "bg-rose-500 text-white"
                    : "glass-subcard text-slate-700 dark:text-slate-200 hover:border-sky-400/60"
                }`}
              >
                <FileAudio className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                {isRecordingAudio ? "Stop" : "Voice Clip"}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="glass-subcard inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-400/60 transition"
              >
                <Paperclip className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                Attach
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,audio/*,application/pdf"
                onChange={(e) => void handleFilesSelected(e.target.files)}
                className="hidden"
                aria-label="Attach photos, audio, or PDFs"
              />
            </div>

            {/* Attachments */}
            {attachments.length > 0 && (
              <ul className="space-y-1.5" aria-label="Attached files">
                {attachments.map((att, idx) => (
                  <li
                    key={`${att.name}-${idx}`}
                    className="glass-subcard flex items-center justify-between rounded-xl px-3 py-1.5 text-xs"
                  >
                    <span className="flex items-center gap-2 truncate text-slate-700 dark:text-slate-200">
                      {att.mimeType.startsWith("image/") ? (
                        <FileImage className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                      ) : att.mimeType.startsWith("audio/") ? (
                        <FileAudio className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                      ) : (
                        <FileText className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                      )}
                      <span className="truncate">{att.name}</span>
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${att.name}`}
                      onClick={() =>
                        setAttachments((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-slate-400 hover:text-rose-500 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Location & Language */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="relative">
                <MapPin
                  className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="location-input"
                  type="text"
                  aria-label="Location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Location / Landmark"
                  className="glass-subcard w-full rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400"
                />
              </div>

              <select
                id="language-select"
                aria-label="Output Language"
                value={preferredLanguage}
                onChange={(e) => {
                  const nextLang = e.target.value;
                  setPreferredLanguage(nextLang);
                  if (plan && (rawText.trim() || attachments.length > 0)) {
                    void runAnalysis(undefined, nextLang);
                  }
                }}
                className="glass-subcard w-full rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang} className="bg-white dark:bg-slate-900">
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            {/* Context Chips */}
            <div className="flex flex-wrap gap-1.5">
              {VULNERABILITY_OPTIONS.map((opt) => {
                const active = vulnerabilities.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleVulnerability(opt.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "bg-amber-500 text-slate-950 shadow-sm"
                        : "glass-subcard text-slate-600 dark:text-slate-300 hover:border-amber-400/50"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-600 dark:text-rose-200"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              disabled={isLoading}
              onClick={() => void runAnalysis()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/25 hover:brightness-110 disabled:opacity-55 transition"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Generate Action Plan
                </>
              )}
            </button>
          </section>

          {/* Action Plan Output */}
          {plan && (
            <div className="lg:col-span-7">
              <ActionPlanView
                plan={plan}
                language={planLanguage}
                responseMs={responseMs}
                onRefineWithNote={handleRefine}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
