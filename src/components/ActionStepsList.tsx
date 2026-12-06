import { Check } from "lucide-react";
import type { ActionStep } from "../../shared/types";

interface ActionStepsListProps {
  heading: string;
  steps: ActionStep[];
  completedIds: Record<string, boolean>;
  onToggleStep: (id: string) => void;
}

/**
 * Accessible numbered checklist of immediate life-saving action steps.
 */
export function ActionStepsList({
  heading,
  steps,
  completedIds,
  onToggleStep,
}: ActionStepsListProps) {
  return (
    <div className="glass-panel rounded-3xl p-5 space-y-3">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{heading}</h3>

      <ol className="space-y-2.5">
        {steps.map((step, index) => {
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
                  onClick={() => onToggleStep(step.id)}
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
                      onClick={() => onToggleStep(step.id)}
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
  );
}
