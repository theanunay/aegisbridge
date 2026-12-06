import { useRef, useState } from "react";
import {
  ChevronDown,
  FileAudio,
  FileImage,
  FileText,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Paperclip,
  Send,
  Trash2,
} from "lucide-react";
import type { InputAttachment, VulnerabilityFlag } from "../../shared/types";
import { DEMO_SCENARIOS } from "../data/scenarios";

const VULNERABILITY_OPTIONS: { id: VulnerabilityFlag; label: string }[] = [
  { id: "elderly", label: "Elderly" },
  { id: "infant_child", label: "Child" },
  { id: "pregnant", label: "Pregnant" },
  { id: "chronic_illness", label: "Chronic" },
  { id: "mobility_impaired", label: "Mobility" },
  { id: "alone", label: "Alone" },
];

const LANGUAGES = ["English", "Hindi", "Bengali", "Tamil", "Telugu", "Marathi"];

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
export function IntakeComposer({
  compact,
  rawText,
  location,
  vulnerabilities,
  preferredLanguage,
  attachments,
  isLoading,
  errorMsg,
  isDictating,
  isRecordingAudio,
  onTextChange,
  onLocationChange,
  onLanguageChange,
  onToggleVulnerability,
  onSelectFiles,
  onRemoveAttachment,
  onLoadScenario,
  onToggleDictation,
  onToggleAudioRecording,
  onSubmit,
}: IntakeComposerProps) {
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <section
      aria-label="Situation Input"
      className={`${compact ? "lg:col-span-5 lg:sticky lg:top-20" : ""} glass-panel rounded-3xl p-5 sm:p-6 space-y-4`}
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
                    onLoadScenario(s.id);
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
          rows={compact ? 5 : 6}
          value={rawText}
          onChange={(e) => onTextChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              onSubmit();
            }
          }}
          placeholder="Describe symptoms, paste weather/traffic alerts, or attach prescriptions, photos, or audio..."
          className="glass-subcard w-full rounded-2xl p-3.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 resize-y"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleDictation}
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
          onClick={onToggleAudioRecording}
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
          onChange={(e) => onSelectFiles(e.target.files)}
          className="hidden"
          aria-label="Attach photos, audio, or PDFs"
        />
      </div>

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
                onClick={() => onRemoveAttachment(idx)}
                className="text-slate-400 hover:text-rose-500 transition"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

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
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder="Location / Landmark"
            className="glass-subcard w-full rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400"
          />
        </div>

        <select
          id="language-select"
          aria-label="Output Language"
          value={preferredLanguage}
          onChange={(e) => onLanguageChange(e.target.value)}
          className="glass-subcard w-full rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang} value={lang} className="bg-white dark:bg-slate-900">
              {lang}
            </option>
          ))}
        </select>
      </div>

      <div role="group" aria-label="Vulnerability Context" className="flex flex-wrap gap-1.5">
        {VULNERABILITY_OPTIONS.map((opt) => {
          const active = vulnerabilities.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => onToggleVulnerability(opt.id)}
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
        onClick={onSubmit}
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
  );
}
