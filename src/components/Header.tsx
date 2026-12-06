import { Moon, Shield, Sun } from "lucide-react";

export interface HealthStatus {
  status: string;
  geminiConfigured: boolean;
  apiIssue?: string | null;
  model: string;
}

interface HeaderProps {
  health: HealthStatus | null;
  isDark: boolean;
  onToggleTheme: () => void;
}

/**
 * Top navigation header displaying service status and accessible Light/Dark theme toggle.
 */
export function Header({ health, isDark, onToggleTheme }: HeaderProps) {
  const statusLabel = health?.apiIssue
    ? "Rule Engine (Quota)"
    : health?.geminiConfigured
      ? "Gemini Live"
      : "Rule Engine";

  const statusTitle = health?.apiIssue
    ? health.apiIssue
    : health?.geminiConfigured
      ? `Connected to ${health.model}`
      : "Running deterministic safety engine";

  const isLive = Boolean(health?.geminiConfigured && !health?.apiIssue);

  return (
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
            title={statusTitle}
            className="glass-subcard inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${isLive ? "bg-emerald-500" : "bg-amber-500"}`}
            />
            {statusLabel}
          </span>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={isDark}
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
  );
}
