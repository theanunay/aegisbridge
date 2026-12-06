import { useEffect, useState } from "react";
import { Ban } from "lucide-react";
import type { VerifiedActionPlan } from "../../shared/types";
import { getUiStrings } from "../utils/uiTranslations";
import { PlanSummaryCard } from "./PlanSummaryCard";
import { ActionStepsList } from "./ActionStepsList";
import { PlanDetailsPanel } from "./PlanDetailsPanel";

interface ActionPlanViewProps {
  plan: VerifiedActionPlan;
  language: string;
  responseMs: number | null;
  onRefineWithNote: (note: string) => void;
}

/**
 * Coordinates the verified action plan layout, TTS playback, and step completion state.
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

  const ui = getUiStrings(language);
  const langCode = ui.speechLang.split("-")[0];

  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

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
      `${ui.urgencyLabels[plan.urgency]}. ${plan.situationSummary} ${stepsText}`
    );
    utterance.lang = ui.speechLang;
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <section
      lang={langCode}
      aria-label="Action Plan"
      aria-live="assertive"
      className="space-y-4"
    >
      <PlanSummaryCard
        urgency={plan.urgency}
        situationSummary={plan.situationSummary}
        urgencyReason={plan.urgencyReason}
        helplines={plan.helplines}
        responseMs={responseMs}
        isSpeaking={isSpeaking}
        copiedSos={copiedSos}
        ui={ui}
        onToggleSpeak={handleSpeak}
        onCopySos={handleCopySos}
      />

      <ActionStepsList
        heading={ui.whatToDo}
        steps={plan.immediateActions}
        completedIds={completedIds}
        onToggleStep={(id) => setCompletedIds((prev) => ({ ...prev, [id]: !prev[id] }))}
      />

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

      <PlanDetailsPanel
        observedFacts={plan.observedFacts}
        missingContext={plan.missingContext}
        sosDispatchCard={plan.sosDispatchCard}
        safetyDisclaimer={plan.verificationAudit.safetyDisclaimer}
        ui={ui}
        onSubmitFollowUp={onRefineWithNote}
      />
    </section>
  );
}
