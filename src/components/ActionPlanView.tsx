import { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  HelpCircle,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import type { UrgencyLevel, VerifiedActionPlan } from "../../shared/types";

interface ActionPlanViewProps {
  plan: VerifiedActionPlan;
  onRefineWithAnswer: (question: string, answer: string) => void;
}

const URGENCY_STYLES: Record<
  UrgencyLevel,
  {
    banner: string;
    badge: string;
    label: string;
  }
> = {
  CRITICAL: {
    banner: "border-rose-500/70 bg-rose-950/70 text-rose-100",
    badge: "bg-rose-600 text-white",
    label: "CRITICAL EMERGENCY",
  },
  HIGH: {
    banner: "border-amber-500/70 bg-amber-950/60 text-amber-100",
    badge: "bg-amber-500 text-slate-950",
    label: "HIGH PRIORITY",
  },
  MODERATE: {
    banner: "border-sky-500/60 bg-sky-950/50 text-sky-100",
    badge: "bg-sky-500 text-slate-950",
    label: "MODERATE PRIORITY",
  },
  LOW: {
    banner: "border-emerald-500/60 bg-emerald-950/40 text-emerald-100",
    badge: "bg-emerald-500 text-slate-950",
    label: "LOW PRIORITY",
  },
};

export function ActionPlanView({ plan, onRefineWithAnswer }: ActionPlanViewProps) {
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});
  const [copiedSos, setCopiedSos] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [clarifyInputs, setClarifyInputs] = useState<Record<number, string>>({});

  const style = URGENCY_STYLES[plan.urgency];

  const toggleStep = (id: string) => {
    setCompletedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopySos = async () => {
    try {
      await navigator.clipboard.writeText(plan.sosDispatchCard);
      setCopiedSos(true);
      setTimeout(() => setCopiedSos(false), 2500);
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
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <section
      aria-label="Verified Action Plan"
      aria-live="assertive"
      className="space-y-5"
    >
      {/* Urgency Header Banner */}
      <div className={`rounded-2xl border-2 p-5 shadow-lg ${style.banner}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold tracking-wide ${style.badge}`}
              >
                <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                {style.label}
              </span>
              <span className="rounded-full border border-white/20 bg-black/30 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider">
                {plan.domain.replace("_", " / ")}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  plan.engineMode === "gemini-live"
                    ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/40"
                    : "bg-slate-800 text-slate-200 border border-slate-600"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {plan.engineMode === "gemini-live"
                  ? `Live Gemini (${plan.modelUsed})`
                  : "Local Deterministic Rules"}
              </span>
            </div>
            <h2 className="text-xl font-bold leading-snug text-white">
              {plan.situationSummary}
            </h2>
            <p className="text-sm opacity-90">{plan.urgencyReason}</p>
          </div>

          <button
            type="button"
            onClick={handleSpeak}
            aria-label={isSpeaking ? "Stop reading action plan" : "Read action plan aloud"}
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-black/30 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-black/50"
          >
            {isSpeaking ? (
              <>
                <VolumeX className="h-4 w-4" aria-hidden="true" />
                Stop Audio
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                Read Aloud
              </>
            )}
          </button>
        </div>
      </div>

      {/* Immediate Life-Saving Actions */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold text-white">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            Immediate Verified Actions
          </h3>
          <span className="text-xs text-slate-400">Check off as you complete each step</span>
        </div>

        <ol className="space-y-3">
          {plan.immediateActions.map((step, index) => {
            const checked = Boolean(completedIds[step.id]);
            return (
              <li
                key={step.id}
                className={`rounded-xl border p-4 transition ${
                  checked
                    ? "border-emerald-700/60 bg-emerald-950/30 opacity-75"
                    : "border-slate-700/80 bg-slate-950/60"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    id={`step-${step.id}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStep(step.id)}
                    className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-emerald-500"
                  />
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor={`step-${step.id}`}
                        className={`cursor-pointer font-semibold ${
                          checked ? "line-through text-slate-400" : "text-white"
                        }`}
                      >
                        {index + 1}. {step.title}
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-medium text-sky-300">
                          {step.timeframe}
                        </span>
                        {step.verifiedByRule && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300 border border-emerald-500/30">
                            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                            Rule-Verified
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-300">{step.detail}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Helplines & SOS Dispatch Card */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
            <PhoneCall className="h-5 w-5 text-sky-400" aria-hidden="true" />
            Verified Emergency Helplines
          </h3>
          <ul className="space-y-2.5">
            {plan.helplines.map((h) => (
              <li
                key={`${h.name}-${h.number}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{h.name}</p>
                  <p className="text-xs text-slate-400">{h.description}</p>
                </div>
                <a
                  href={`tel:${h.number.replace(/[^0-9+]/g, "")}`}
                  className="shrink-0 rounded-lg bg-sky-500 px-3 py-1.5 text-sm font-bold text-slate-950 transition hover:bg-sky-400"
                >
                  Call {h.number}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 flex flex-col justify-between">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white">Structured SOS Dispatch Card</h3>
              <button
                type="button"
                onClick={handleCopySos}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700"
              >
                <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                {copiedSos ? "Copied!" : "Copy SOS"}
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-200">
              {plan.sosDispatchCard}
            </pre>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Ready to paste into WhatsApp, SMS, or read aloud to an emergency operator.
          </p>
        </div>
      </div>

      {/* Do Not Do Warnings */}
      {plan.doNotDo.length > 0 && (
        <div className="rounded-2xl border border-rose-800/60 bg-rose-950/30 p-5">
          <h3 className="mb-2.5 flex items-center gap-2 text-base font-bold text-rose-200">
            <XCircle className="h-5 w-5 text-rose-400" aria-hidden="true" />
            Do Not Do (Safety Contraindications)
          </h3>
          <ul className="space-y-1.5 text-sm text-rose-100/90 list-disc pl-5">
            {plan.doNotDo.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Ground-Truth Transparency: Observed vs Inferred vs Missing */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
            Observed Facts
          </h4>
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300 list-disc pl-4">
            {plan.observedFacts.length > 0 ? (
              plan.observedFacts.map((fact) => <li key={fact}>{fact}</li>)
            ) : (
              <li>No direct factual tokens extracted.</li>
            )}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Inferred Risks
          </h4>
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300 list-disc pl-4">
            {plan.inferredRisks.map((risk) => (
              <li key={risk}>{risk}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-300">
            Missing / Unverified Context
          </h4>
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300 list-disc pl-4">
            {plan.missingContext.length > 0 ? (
              plan.missingContext.map((item) => <li key={item}>{item}</li>)
            ) : (
              <li>Core context provided.</li>
            )}
          </ul>
        </div>
      </div>

      {/* Interactive Clarifying Questions */}
      {plan.clarifyingQuestions.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
            <HelpCircle className="h-5 w-5 text-sky-400" aria-hidden="true" />
            Clarify to Refine Decision
          </h3>
          <div className="space-y-3">
            {plan.clarifyingQuestions.map((question, idx) => (
              <div
                key={question}
                className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 sm:flex-row sm:items-center"
              >
                <p className="flex-1 text-sm text-slate-200">{question}</p>
                <div className="flex gap-2 sm:w-80">
                  <input
                    type="text"
                    aria-label={`Answer for: ${question}`}
                    placeholder="Type answer & refine..."
                    value={clarifyInputs[idx] || ""}
                    onChange={(e) =>
                      setClarifyInputs((prev) => ({ ...prev, [idx]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500"
                  />
                  <button
                    type="button"
                    disabled={!clarifyInputs[idx]?.trim()}
                    onClick={() => {
                      const ans = clarifyInputs[idx]?.trim();
                      if (!ans) return;
                      onRefineWithAnswer(question, ans);
                      setClarifyInputs((prev) => ({ ...prev, [idx]: "" }));
                    }}
                    className="shrink-0 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-40"
                  >
                    Update
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Verification Audit Footer */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-4 text-xs text-slate-400 space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-slate-300 font-semibold">
          <ShieldAlert className="h-4 w-4 text-sky-400" aria-hidden="true" />
          Verification Audit:
          {plan.verificationAudit.checksPassed.map((check) => (
            <span
              key={check}
              className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] font-normal text-slate-300"
            >
              {check}
            </span>
          ))}
        </div>
        <p>{plan.verificationAudit.safetyDisclaimer}</p>
      </div>
    </section>
  );
}
