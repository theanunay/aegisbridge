import { useEffect, useState } from "react";
import { MAX_ATTACHMENTS } from "../shared/constants";
import type {
  AnalyzeRequest,
  InputAttachment,
  VerifiedActionPlan,
  VulnerabilityFlag,
} from "../shared/types";
import { DEMO_SCENARIOS } from "./data/scenarios";
import { prepareAttachment } from "./utils/mediaHelpers";
import { useVoiceCapture } from "./hooks/useVoiceCapture";
import { Header, type HealthStatus } from "./components/Header";
import { IntakeComposer } from "./components/IntakeComposer";
import { ActionPlanView } from "./components/ActionPlanView";

const RETRY_DELAY_MS = 1500;

/**
 * Root coordinator managing intake state, theme persistence, and triage API calls.
 */
export function App() {
  const [rawText, setRawText] = useState("");
  const [location, setLocation] = useState("");
  const [vulnerabilities, setVulnerabilities] = useState<VulnerabilityFlag[]>([]);
  const [preferredLanguage, setPreferredLanguage] = useState("English");
  const [attachments, setAttachments] = useState<InputAttachment[]>([]);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("aegis_theme");
      if (saved) return saved === "dark";
    } catch {
      // ignore storage access errors
    }
    return true;
  });

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [plan, setPlan] = useState<VerifiedActionPlan | null>(null);
  const [planLanguage, setPlanLanguage] = useState("English");
  const [responseMs, setResponseMs] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refreshHealth = () => {
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: HealthStatus | null) => {
        if (data) setHealth(data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    try {
      localStorage.setItem("aegis_theme", isDark ? "dark" : "light");
    } catch {
      // ignore storage access errors
    }
  }, [isDark]);

  useEffect(() => {
    refreshHealth();
  }, []);

  const voice = useVoiceCapture({
    language: preferredLanguage,
    attachmentCount: attachments.length,
    onTranscript: (chunk) => setRawText((prev) => (prev ? `${prev}\n${chunk}` : chunk)),
    onAudioRecorded: (att) => setAttachments((prev) => [...prev, att]),
    onError: (msg) => setErrorMsg(msg),
  });

  const toggleVulnerability = (flag: VulnerabilityFlag) => {
    setVulnerabilities((prev) =>
      prev.includes(flag) ? prev.filter((item) => item !== flag) : [...prev, flag]
    );
  };

  const handleLoadScenario = (scenarioId: string) => {
    const scenario = DEMO_SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) return;
    setRawText(scenario.rawText);
    setLocation(scenario.location);
    setVulnerabilities(scenario.vulnerabilities);
    setErrorMsg(null);
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);

    const remainingSlots = MAX_ATTACHMENTS - attachments.length;
    if (remainingSlots <= 0) {
      setErrorMsg(`Maximum ${MAX_ATTACHMENTS} attachments allowed.`);
      return;
    }

    const next: InputAttachment[] = [];
    for (const file of Array.from(files).slice(0, remainingSlots)) {
      try {
        next.push(await prepareAttachment(file));
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to load file.");
      }
    }
    if (next.length > 0) {
      setAttachments((prev) => [...prev, ...next]);
    }
  };

  const runAnalysis = async (overrideText?: string, overrideLang?: string) => {
    const textToSend = overrideText !== undefined ? overrideText : rawText;
    const targetLanguage = overrideLang !== undefined ? overrideLang : preferredLanguage;
    if (!textToSend.trim() && attachments.length === 0) {
      setErrorMsg("Enter text, voice input, or attach a file.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    const startedAt = performance.now();

    const payload: AnalyzeRequest = {
      rawText: textToSend,
      location: location.trim() || undefined,
      vulnerabilities,
      attachments,
      preferredLanguage: targetLanguage,
    };

    const postAnalyze = () =>
      fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

    try {
      let response: Response;
      try {
        response = await postAnalyze();
      } catch {
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
        response = await postAnalyze();
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Analysis failed.");
      }

      setResponseMs(Math.round(performance.now() - startedAt));
      setPlanLanguage(targetLanguage);
      setPlan(data as VerifiedActionPlan);
      refreshHealth();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setErrorMsg(
        msg && msg !== "Failed to fetch"
          ? msg
          : "Server is waking up or unreachable. Please tap Generate Action Plan again in a few seconds."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLanguageChange = (nextLang: string) => {
    setPreferredLanguage(nextLang);
    if (plan && (rawText.trim() || attachments.length > 0)) {
      void runAnalysis(undefined, nextLang);
    }
  };

  const handleRefine = (note: string) => {
    const updated = `${rawText}\n${note}`.trim();
    setRawText(updated);
    void runAnalysis(updated);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <Header health={health} isDark={isDark} onToggleTheme={() => setIsDark((v) => !v)} />

      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <div
          className={
            plan
              ? "grid gap-6 lg:grid-cols-12 items-start"
              : "mx-auto max-w-3xl pt-4 sm:pt-8"
          }
        >
          <IntakeComposer
            compact={Boolean(plan)}
            rawText={rawText}
            location={location}
            vulnerabilities={vulnerabilities}
            preferredLanguage={preferredLanguage}
            attachments={attachments}
            isLoading={isLoading}
            errorMsg={errorMsg}
            isDictating={voice.isDictating}
            isRecordingAudio={voice.isRecordingAudio}
            onTextChange={setRawText}
            onLocationChange={setLocation}
            onLanguageChange={handleLanguageChange}
            onToggleVulnerability={toggleVulnerability}
            onSelectFiles={(files) => void handleFilesSelected(files)}
            onRemoveAttachment={(idx) =>
              setAttachments((prev) => prev.filter((_, i) => i !== idx))
            }
            onLoadScenario={handleLoadScenario}
            onToggleDictation={voice.toggleDictation}
            onToggleAudioRecording={() => void voice.toggleAudioRecording()}
            onSubmit={() => void runAnalysis()}
          />

          {plan && (
            <div className="lg:col-span-7">
              <ActionPlanView
                plan={plan}
                language={planLanguage}
                responseMs={responseMs}
                onRefineWithNote={handleRefine}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
