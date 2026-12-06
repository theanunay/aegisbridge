import { useState } from "react";
import {
  AlertOctagon,
  Check,
  ClipboardCopy,
  PhoneCall,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import type { UrgencyLevel, VerifiedActionPlan } from "../../shared/types";

interface ActionPlanViewProps {
  plan: VerifiedActionPlan;
  responseMs: number | null;
  onRefineWithNote: (note: string) => void;
}

const URGENCY_THEME: Record<
  UrgencyLevel,
  {
    badge: string;
    ring: string;
    label: string;
  }
> = {
  CRITICAL: {
    badge: "bg-rose-600 text-white shadow-sm shadow-rose-600/30",
    ring: "border-rose-500/40",
    label: "CRITICAL",
  },
  HIGH: {
    badge: "bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/30",
    ring: "border-amber-500/40",
    label: "HIGH",
  },
  MODERATE: {
    badge: "bg-sky-500 text-white shadow-sm shadow-sky-500/30",
    ring: "border-sky-500/35",
    label: "MODERATE",
  },
  LOW: {
    badge: "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30",
    ring: "border-emerald-500/35",
    label: "LOW",
  },
};

type ContextTab = "observed" | "risks" | "missing";

export function ActionPlanView({
  plan,
  responseMs,
  onRefineWithNote,
}: ActionPlanViewProps) {
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});
  const [copiedSos, setCopiedSos] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeTab, setActiveTab] = useState<ContextTab>("observed");
  const [followUp, setFollowUp] = useState("");

  const theme = URGENCY_THEME[plan.urgency];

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
      .map((s, idx) => `Step ${idx + 1}: ${s.title}. ${s.detail}`)
      .join(" ");
    const utterance = new SpeechSynthesisUtterance(
      `${plan.urgency} priority. ${plan.situationSummary} ${stepsText}`
    );
    utterance.rate = 0.98;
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

  const tabItems: { id: ContextTab; label: string; count: number; list: string[] }[] = [
    {
      id: "observed",
      label: "Observed",
      count: plan.observedFacts.length,
      list: plan.observedFacts,
    },
    {
      id: "risks",
      label: "Risks",
      count: plan.inferredRisks.length,
      list: plan.inferredRisks,
    },
    {
      id: "missing",
      label: "Missing",
      count: plan.missingContext.length,
      list: plan.missingContext,
    },
  ];

  const currentTabList = tabItems.find((t) => t.id === activeTab)?.list || [];

  return (
    <section
      aria-label="Verified Action Plan"
      aria-live="assertive"
      className="space-y-4"
    >
      {/* Summary Header */}
      <div className={`glass-panel rounded-2xl p-5 border ${theme.ring}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2 flex-1 min-w-[220px]">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wider ${theme.badge}`}
              >
                <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                {theme.label}
              </span>
              <span className="glass-subcard rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                {plan.domain.replace("_", " / ")}
              </span>
              {responseMs !== null && (
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {(responseMs / 1000).toFixed(2)}s
                </span>
              )}
            </div>

            <h2 className="text-lg font-bold leading-snug text-slate-900 dark:text-white">
              {plan.situationSummary}
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {plan.urgencyReason}
            </p>
          </div>

          <button
            type="button"
            onClick={handleSpeak}
            aria-label={isSpeaking ? "Stop audio" : "Listen"}
            className="glass-subcard inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/70 transition"
          >
            {isSpeaking ? (
              <>
                <VolumeX className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                Stop
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                Listen
              </>
            )}
          </button>
        </div>
      </div>

      {/* Action Steps */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Action Plan
          </h3>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {plan.engineMode === "gemini-live" ? plan.modelUsed : "Rule Engine"}
          </span>
        </div>

        <ol className="space-y-2.5">
          {plan.immediateActions.map((step, index) => {
            const checked = Boolean(completedIds[step.id]);
            return (
              <li
                key={step.id}
                onClick={() => toggleStep(step.id)}
                className={`glass-subcard cursor-pointer rounded-xl p-3.5 transition ${
                  checked ? "opacity-55" : "hover:border-sky-400/50"
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={step.title}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleStep(step.id);
                    }}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      checked
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-slate-400/60 dark:border-slate-600 bg-transparent"
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>

                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          checked
                            ? "line-through text-slate-500 dark:text-slate-400"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {index + 1}. {step.title}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                          {step.timeframe}
                        </span>
                        {step.verifiedByRule && (
                          <span
                            title="Rule-Verified"
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                          >
                            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                            Verified
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {step.detail}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Avoid + Helplines + SOS */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Emergency Contacts */}
        <div className="glass-panel rounded-2xl p-4 space-y-2.5">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            <PhoneCall className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
            Emergency Contacts
          </h3>
          <div className="space-y-2">
            {plan.helplines.map((h) => (
              <div
                key={`${h.name}-${h.number}`}
                className="glass-subcard flex items-center justify-between gap-2 rounded-xl px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {h.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {h.description}
                  </p>
                </div>
                <a
                  href={`tel:${h.number.replace(/[^0-9+]/g, "")}`}
                  className="shrink-0 rounded-lg bg-sky-500 px-2.5 py-1 text-xs font-bold text-white hover:bg-sky-600 transition"
                >
                  {h.number}
                </a>
              </div>
            ))}
          </div>
        </div>

        {/* SOS Dispatch */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              SOS Dispatch
            </h3>
            <button
              type="button"
              onClick={handleCopySos}
              className="glass-subcard inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/70 transition"
            >
              <ClipboardCopy className="h-3 w-3" aria-hidden="true" />
              {copiedSos ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="glass-subcard whitespace-pre-wrap rounded-xl p-3 font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-200 flex-1">
            {plan.sosDispatchCard}
          </pre>
        </div>
      </div>

      {/* Avoid */}
      {plan.doNotDo.length > 0 && (
        <div className="glass-panel rounded-2xl border border-rose-500/30 p-4 space-y-2">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-300">
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Avoid
          </h3>
          <ul className="space-y-1 text-xs text-slate-700 dark:text-rose-100/90 list-disc pl-4">
            {plan.doNotDo.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Grounding Tabs + Quick Refine */}
      <div className="glass-panel rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1 rounded-xl bg-slate-200/60 dark:bg-slate-950/60 p-1">
            {tabItems.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          {plan.clarifyingQuestions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {plan.clarifyingQuestions.slice(0, 2).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setFollowUp(q + " ")}
                  className="glass-subcard max-w-[240px] truncate rounded-full px-2.5 py-1 text-[11px] text-slate-600 dark:text-slate-300 hover:border-sky-400/60 transition"
                  title={q}
                >
                  + {q}
                </button>
              ))}
            </div>
          )}
        </div>

        <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
          {currentTabList.length > 0 ? (
            currentTabList.map((item) => <li key={item}>{item}</li>)
          ) : (
            <li>None flagged.</li>
          )}
        </ul>

        {/* Follow-up Input */}
        <div className="flex gap-2 pt-1">
          <input
            type="text"
            aria-label="Add clarification or update"
            placeholder="Add vitals, address, or clarification..."
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submitFollowUp();
              }
            }}
            className="glass-subcard flex-1 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400"
          />
          <button
            type="button"
            disabled={!followUp.trim()}
            onClick={submitFollowUp}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-600 disabled:opacity-40 transition"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Update
          </button>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
          {plan.verificationAudit.safetyDisclaimer}
        </p>
      </div>
    </section>
  );
}
