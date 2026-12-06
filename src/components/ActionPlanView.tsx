import { useEffect, useState } from "react";
import {
  AlertOctagon,
  Ban,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  PhoneCall,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { UrgencyLevel, VerifiedActionPlan } from "../../shared/types";
import { getUiStrings } from "../utils/uiTranslations";

interface ActionPlanViewProps {
  plan: VerifiedActionPlan;
  language: string;
  responseMs: number | null;
  onRefineWithNote: (note: string) => void;
}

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

/**
 * Renders the verified action plan with localized headings, TTS playback, and accessible controls.
 */
export function ActionPlanView({
  plan,
  language,
  responseMs,
  onRefineWithNote,
}: ActionPlanViewProps) {
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});
  const [copiedSos, setCopiedSos] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [followUp, setFollowUp] = useState("");

  const theme = URGENCY_THEME[plan.urgency];
  const ui = getUiStrings(language);
  const urgencyLabel = ui.urgencyLabels[plan.urgency];
  const langCode = ui.speechLang.split("-")[0];

  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleStep = (id: string) => {
    setCompletedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopySos = async () => {
    try {
      await navigator.clipboard.writeText(plan.sosDispatchCard);
      setCopiedSos(true);
      setTimeout(() => setCopiedSos(false), 2000);
    } catch {
      setCopiedSos(false);
    }
  };

  const handleSpeak = () => {
    if (!("speechSynthesis" in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const stepsText = plan.immediateActions
      .map((s, idx) => `${idx + 1}. ${s.title}. ${s.detail}`)
      .join(" ");
    const utterance = new SpeechSynthesisUtterance(
      `${urgencyLabel}. ${plan.situationSummary} ${stepsText}`
    );
    utterance.lang = ui.speechLang;
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const submitFollowUp = () => {
    const trimmed = followUp.trim();
    if (!trimmed) return;
    setFollowUp("");
    onRefineWithNote(trimmed);
  };

  const topHelplines = plan.helplines.slice(0, 3);

  return (
    <section
      lang={langCode}
      aria-label="Action Plan"
      aria-live="assertive"
      className="space-y-4"
    >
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
              {plan.situationSummary}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{plan.urgencyReason}</p>
          </div>

          <button
            type="button"
            onClick={handleSpeak}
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
          {topHelplines.map((h) => (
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
            onClick={handleCopySos}
            className="glass-subcard inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/70 transition"
          >
            <ClipboardCopy className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
            {copiedSos ? ui.messageCopied : ui.copyHelpMessage}
          </button>
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ui.whatToDo}</h3>

        <ol className="space-y-2.5">
          {plan.immediateActions.map((step, index) => {
            const checked = Boolean(completedIds[step.id]);
            return (
              <li
                key={step.id}
                className={`glass-subcard rounded-2xl p-4 transition ${
                  checked ? "opacity-55" : "hover:border-sky-400/50"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={step.title}
                    onClick={() => toggleStep(step.id)}
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                      checked
                        ? "bg-emerald-500 text-white"
                        : "bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30"
                    }`}
                  >
                    {checked ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
                  </button>

                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleStep(step.id)}
                        className={`text-left text-sm font-semibold ${
                          checked
                            ? "line-through text-slate-500 dark:text-slate-400"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {step.title}
                      </button>
                      <span className="rounded-full bg-slate-200/70 dark:bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        {step.timeframe}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {step.detail}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {plan.doNotDo.length > 0 && (
        <div className="glass-panel rounded-3xl border border-rose-500/30 p-5 space-y-2.5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-rose-600 dark:text-rose-300">
            <Ban className="h-4 w-4" aria-hidden="true" />
            {ui.doNotDo}
          </h3>
          <ul className="space-y-1.5 text-sm text-slate-700 dark:text-rose-100/90 list-disc pl-5">
            {plan.doNotDo.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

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
                submitFollowUp();
              }
            }}
            className="glass-subcard flex-1 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400"
          />
          <button
            type="button"
            disabled={!followUp.trim()}
            onClick={submitFollowUp}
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
            {plan.observedFacts.length > 0 && (
              <div>
                <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {ui.noticed}
                </p>
                <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                  {plan.observedFacts.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
            )}

            {plan.missingContext.length > 0 && (
              <div>
                <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {ui.neededNext}
                </p>
                <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                  {plan.missingContext.map((m) => (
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
                {plan.sosDispatchCard}
              </pre>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {plan.verificationAudit.safetyDisclaimer}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
