import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  FileAudio,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Paperclip,
  Send,
} from "lucide-react";
import { SUPPORTED_LANGUAGES } from "../../shared/constants";
import type { InputAttachment, VulnerabilityFlag } from "../../shared/types";
import { DEMO_SCENARIOS } from "../data/scenarios";
import { AttachmentList } from "./AttachmentList";

const VULNERABILITY_OPTIONS: { id: VulnerabilityFlag; label: string }[] = [
  { id: "elderly", label: "Elderly" },
  { id: "infant_child", label: "Child" },
  { id: "pregnant", label: "Pregnant" },
  { id: "chronic_illness", label: "Chronic" },
  { id: "mobility_impaired", label: "Mobility" },
  { id: "alone", label: "Alone" },
];

interface IntakeComposerProps {
  compact: boolean;
  rawText: string;
  location: string;
  vulnerabilities: VulnerabilityFlag[];
  preferredLanguage: string;
  attachments: InputAttachment[];
  isLoading: boolean;
  errorMsg: string | null;
  isDictating: boolean;
  isRecordingAudio: boolean;
  onTextChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onLanguageChange: (value: string) => void;
  onToggleVulnerability: (flag: VulnerabilityFlag) => void;
  onSelectFiles: (files: FileList | null) => void;
  onRemoveAttachment: (index: number) => void;
  onLoadScenario: (id: string) => void;
  onToggleDictation: () => void;
  onToggleAudioRecording: () => void;
  onSubmit: () => void;
}

/**
 * Multimodal input composer supporting text, presets, speech dictation, audio clips, and compressed files.
 */
export function IntakeComposer(props: IntakeComposerProps) {
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!presetMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPresetMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [presetMenuOpen]);

  return (
    <section
      aria-label="Situation Input"
      className={`${props.compact ? "lg:col-span-5 lg:sticky lg:top-20" : ""} glass-panel rounded-3xl p-5 sm:p-6 space-y-4`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
          Situation Intake
        </h2>

        <div className="relative">
          <button
            type="button"
            aria-expanded={presetMenuOpen}
            aria-haspopup="menu"
            onClick={() => setPresetMenuOpen((v) => !v)}
            className="glass-subcard inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
          >
            Presets
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {presetMenuOpen && (
            <div
              role="menu"
              className="glass-panel absolute right-0 mt-1.5 w-64 rounded-xl p-1.5 z-20 space-y-1"
            >
              {DEMO_SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    props.onLoadScenario(s.id);
                    setPresetMenuOpen(false);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-sky-500/10 transition"
                >
                  <div className="font-semibold text-slate-900 dark:text-white">{s.badge}</div>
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
          rows={props.compact ? 5 : 6}
          value={props.rawText}
          onChange={(e) => props.onTextChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              props.onSubmit();
            }
          }}
          placeholder="Describe symptoms, paste weather/traffic alerts, or attach prescriptions, photos, or audio..."
          className="glass-subcard w-full rounded-2xl p-3.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 resize-y"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={props.onToggleDictation}
          aria-pressed={props.isDictating}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            props.isDictating
              ? "bg-rose-500 text-white"
              : "glass-subcard text-slate-700 dark:text-slate-200 hover:border-sky-400/60"
          }`}
        >
          {props.isDictating ? (
            <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Mic className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
          )}
          {props.isDictating ? "Stop" : "Dictate"}
        </button>

        <button
          type="button"
          onClick={props.onToggleAudioRecording}
          aria-pressed={props.isRecordingAudio}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            props.isRecordingAudio
              ? "bg-rose-500 text-white"
              : "glass-subcard text-slate-700 dark:text-slate-200 hover:border-sky-400/60"
          }`}
        >
          <FileAudio className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
          {props.isRecordingAudio ? "Stop" : "Voice Clip"}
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
          onChange={(e) => props.onSelectFiles(e.target.files)}
          className="hidden"
          aria-label="Attach photos, audio, or PDFs"
        />
      </div>

      <AttachmentList attachments={props.attachments} onRemove={props.onRemoveAttachment} />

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
            value={props.location}
            onChange={(e) => props.onLocationChange(e.target.value)}
            placeholder="Location / Landmark"
            className="glass-subcard w-full rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400"
          />
        </div>

        <select
          id="language-select"
          aria-label="Output Language"
          value={props.preferredLanguage}
          onChange={(e) => props.onLanguageChange(e.target.value)}
          className="glass-subcard w-full rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang} value={lang} className="bg-white dark:bg-slate-900">
              {lang}
            </option>
          ))}
        </select>
      </div>

      <div role="group" aria-label="Vulnerability Context" className="flex flex-wrap gap-1.5">
        {VULNERABILITY_OPTIONS.map((opt) => {
          const active = props.vulnerabilities.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => props.onToggleVulnerability(opt.id)}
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

      {props.errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-600 dark:text-rose-200"
        >
          {props.errorMsg}
        </div>
      )}

      <button
        type="button"
        disabled={props.isLoading}
        onClick={props.onSubmit}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/25 hover:brightness-110 disabled:opacity-55 transition"
      >
        {props.isLoading ? (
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
  );
}
