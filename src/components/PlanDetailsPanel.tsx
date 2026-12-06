import { useState } from "react";
import { ChevronDown, ChevronUp, Send } from "lucide-react";
import type { UiStrings } from "../utils/uiTranslations";

interface PlanDetailsPanelProps {
  observedFacts: string[];
  missingContext: string[];
  sosDispatchCard: string;
  safetyDisclaimer: string;
  ui: UiStrings;
  onSubmitFollowUp: (note: string) => void;
}

/**
 * Interactive follow-up refinement bar and collapsible context audit details.
 */
export function PlanDetailsPanel({
  observedFacts,
  missingContext,
  sosDispatchCard,
  safetyDisclaimer,
  ui,
  onSubmitFollowUp,
}: PlanDetailsPanelProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [followUp, setFollowUp] = useState("");

  const handleSubmit = () => {
    const trimmed = followUp.trim();
    if (!trimmed) return;
    setFollowUp("");
    onSubmitFollowUp(trimmed);
  };

  return (
    <div className="glass-panel rounded-3xl p-4 space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          aria-label={ui.followUpPlaceholder}
          placeholder={ui.followUpPlaceholder}
          value={followUp}
          onChange={(e) => setFollowUp(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSubmit();
            }
          }}
          className="glass-subcard flex-1 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400"
        />
        <button
          type="button"
          disabled={!followUp.trim()}
          onClick={handleSubmit}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-600 disabled:opacity-40 transition"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          {ui.updateBtn}
        </button>
      </div>

      <button
        type="button"
        aria-expanded={showDetails}
        onClick={() => setShowDetails((v) => !v)}
        className="flex w-full items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition pt-1"
      >
        <span>{ui.moreDetails}</span>
        {showDetails ? (
          <ChevronUp className="h-4 w-4" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {showDetails && (
        <div className="space-y-3 pt-2 border-t border-slate-200/50 dark:border-white/10 text-xs">
          {observedFacts.length > 0 && (
            <div>
              <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">{ui.noticed}</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                {observedFacts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          )}

          {missingContext.length > 0 && (
            <div>
              <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">
                {ui.neededNext}
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                {missingContext.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">
              {ui.readyMessage}
            </p>
            <pre className="glass-subcard whitespace-pre-wrap rounded-xl p-3 font-mono text-[11px] text-slate-700 dark:text-slate-200">
              {sosDispatchCard}
            </pre>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">{safetyDisclaimer}</p>
        </div>
      )}
    </div>
  );
}
