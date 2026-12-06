import { AlertOctagon, ClipboardCopy, PhoneCall, Volume2, VolumeX } from "lucide-react";
import type { HelplineContact, UrgencyLevel } from "../../shared/types";
import type { UiStrings } from "../utils/uiTranslations";

const URGENCY_THEME: Record<UrgencyLevel, { badge: string; ring: string }> = {
  CRITICAL: {
    badge: "bg-rose-600 text-white shadow-sm shadow-rose-600/30",
    ring: "border-rose-500/45",
  },
  HIGH: {
    badge: "bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/30",
    ring: "border-amber-500/45",
  },
  MODERATE: {
    badge: "bg-sky-500 text-white shadow-sm shadow-sky-500/30",
    ring: "border-sky-500/35",
  },
  LOW: {
    badge: "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30",
    ring: "border-emerald-500/35",
  },
};

interface PlanSummaryCardProps {
  urgency: UrgencyLevel;
  situationSummary: string;
  urgencyReason: string;
  helplines: HelplineContact[];
  responseMs: number | null;
  isSpeaking: boolean;
  copiedSos: boolean;
  ui: UiStrings;
  onToggleSpeak: () => void;
  onCopySos: () => void;
}

/**
 * Displays the urgency banner, plain-language summary, Read-Aloud control, and 1-tap emergency calls.
 */
export function PlanSummaryCard({
  urgency,
  situationSummary,
  urgencyReason,
  helplines,
  responseMs,
  isSpeaking,
  copiedSos,
  ui,
  onToggleSpeak,
  onCopySos,
}: PlanSummaryCardProps) {
  const theme = URGENCY_THEME[urgency];
  const urgencyLabel = ui.urgencyLabels[urgency];

  return (
    <div className={`glass-panel rounded-3xl p-5 border ${theme.ring} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5 flex-1 min-w-[220px]">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${theme.badge}`}
            >
              <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
              {urgencyLabel}
            </span>
            {responseMs !== null && (
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {(responseMs / 1000).toFixed(1)}s
              </span>
            )}
          </div>

          <h2 className="text-lg font-bold leading-snug text-slate-900 dark:text-white">
            {situationSummary}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">{urgencyReason}</p>
        </div>

        <button
          type="button"
          onClick={onToggleSpeak}
          aria-pressed={isSpeaking}
          aria-label={isSpeaking ? ui.stopAudio : ui.readAloud}
          className="glass-subcard inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/70 transition"
        >
          {isSpeaking ? (
            <>
              <VolumeX className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
              {ui.stopAudio}
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
              {ui.readAloud}
            </>
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {helplines.slice(0, 3).map((h) => (
          <a
            key={`${h.name}-${h.number}`}
            href={`tel:${h.number.replace(/[^0-9+]/g, "")}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-sky-500/25 hover:bg-sky-600 transition"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            {ui.callPrefix} {h.number} ({h.name.split(" ")[0]})
          </a>
        ))}

        <button
          type="button"
          onClick={onCopySos}
          className="glass-subcard inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/70 transition"
        >
          <ClipboardCopy className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
          {copiedSos ? ui.messageCopied : ui.copyHelpMessage}
        </button>
      </div>
    </div>
  );
}
