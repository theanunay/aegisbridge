# AegisBridge — Universal Crisis & Care Action Engine

**PromptWars x Hoollow 1.0 Submission**

## 1. Chosen Vertical
**Societal Benefit** — Building a universal bridge between messy human intent and complex real-world emergency, medical, and civic systems.

Real people in crisis rarely type clean structured prompts. They share panicked voice notes, blurry photos of handwritten prescriptions, conflicting WhatsApp forwards, weather alerts, and fragmented symptom histories. **AegisBridge** converts those messy multimodal inputs into **structured, verified, life-saving actions** in seconds.

---

## 2. Approach and Logic

Rather than acting as an unconstrained chatbot, AegisBridge uses a **Two-Stage Verified Decision Pipeline**:

```mermaid
flowchart LR
  A["Messy Inputs (Text, Voice, Photos, Audio, PDFs) + Context"] --> B["Client Efficiency Layer (Image Resize/Compress + MIME Check)"]
  B --> C["Express Security Proxy (Zod Validation, Sanitization, Rate Limiting)"]
  C --> D["Stage 1: Gemini Multimodal Structured Output (JSON Schema)"]
  D --> E["Stage 2: Deterministic Safety & Verification Engine"]
  E --> F["Verified Action Plan (Steps, Helplines, Do-Not-Do, SOS Card)"]
```

### Key Decision Logic
1. **Strict Grounding Separation:** Gemini is constrained via `responseSchema` (`application/json`) to separate:
   - `observedFacts` (explicitly stated or visible in media)
   - `inferredRisks` (clinical/environmental possibilities)
   - `missingContext` (uncertainties such as missing address or onset time)
2. **Deterministic Safety Guardrails (`server/engine/verificationEngine.ts`):**
   - Scans both user inputs and AI output against life-safety rules (cardiac/respiratory distress, poisoning/anaphylaxis, flash flood/electrocution/gas leak, medication interactions, severe weather/heatstroke).
   - **No Down-Ranking:** If a verified critical red flag is detected, the rule engine guarantees `CRITICAL` priority and injects `Rule-Verified` steps and `Do Not Do` warnings—even if an LLM response underestimates severity.
   - **Vulnerability Multiplier:** Automatically elevates `MODERATE` situations to `HIGH` when elderly, infants/children, pregnant individuals, chronic-illness, or mobility-impaired people are involved.
3. **Graceful Offline Degradation:** If `GEMINI_API_KEY` is absent or an upstream API outage occurs, AegisBridge falls back seamlessly to the deterministic rule engine (`local-fallback` mode) so life-safety triage remains functional.
4. **Prompt-Injection Defense:** System instructions explicitly treat pasted WhatsApp forwards, OCR text, and audio transcripts strictly as untrusted observational data.

---

## 3. How the Solution Works

### Tech Stack & Project Structure
- **Frontend:** React 19, TypeScript, Tailwind CSS v3, Lucide Icons, Webpack (`ts-loader`)
- **Backend Proxy:** Node.js, Express 5, Zod, Helmet, CORS, `@google/genai` SDK
- **Testing:** Node.js built-in test runner (`node --test`) + Supertest

```text
├── shared/
│   ├── constants.ts                  # Canonical limits, MIME allowlists & supported languages
│   └── types.ts                      # End-to-end TypeScript contracts
├── server/
│   ├── index.ts                      # Hardened Express app, CSP, trust-proxy & safe error handler
│   ├── config/
│   │   ├── helplines.ts              # Verified emergency helpline directory
│   │   └── safetyRules.ts            # Deterministic life-safety red-flag patterns
│   ├── middleware/rateLimiter.ts     # Memory-bounded per-IP sliding-window limiter
│   ├── schemas/
│   │   ├── geminiSchema.ts           # Strict JSON responseSchema & prompt-injection guard
│   │   └── triageSchema.ts           # Zod bounds, MIME allowlists & control-char sanitization
│   ├── services/geminiService.ts     # Model fallback chain, ThinkingLevel tuning & SHA-256 cache
│   └── engine/
│       ├── verificationEngine.ts     # Deterministic safety audit & vulnerability escalation
│       └── i18nRules.ts              # 6-language rule packs (EN, HI, BN, TA, TE, MR)
├── src/
│   ├── App.tsx                       # Root state & resilient API retry coordinator
│   ├── hooks/useVoiceCapture.ts      # Live speech dictation & WebM audio capture hook
│   ├── components/
│   │   ├── Header.tsx                # Status pill & accessible Light/Dark toggle
│   │   ├── IntakeComposer.tsx        # Multimodal intake form, presets & file attachments
│   │   ├── AttachmentList.tsx        # Accessible attached media pills
│   │   ├── ActionPlanView.tsx        # Localized triage coordinator & TTS playback
│   │   ├── PlanSummaryCard.tsx       # Urgency banner, Read-Aloud & 1-tap helplines
│   │   ├── ActionStepsList.tsx       # Semantic numbered checklist
│   │   └── PlanDetailsPanel.tsx      # Follow-up bar & collapsible audit details
│   └── utils/                        # Client image compression & UI localization strings
└── tests/                            # API, security, Gemini mock, rule-audit & i18n test suites
```

### Setup & Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Get a free Gemini API Key (Google AI Studio):**
   - Visit [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey) and sign in with your Google account.
   - Click **Create API key** and copy the key.
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Paste your key into `.env`:
     ```env
     GEMINI_API_KEY=your_actual_key_here
     GEMINI_MODEL=gemini-3.1-flash-lite
     PORT=3001
     ```
   > **Note:** Even without a key, the app runs in **Local Verification Mode** for text triage and automated tests. Adding `GEMINI_API_KEY` unlocks live Gemini multimodal reasoning across images, audio clips, and PDFs.

3. **Build and run the application:**
   ```bash
   npm run build
   npm start
   ```
   Or for hot-rebuilding development mode:
   ```bash
   npm run dev
   ```
   Open in your browser: `http://localhost:3001` (health endpoint: `http://localhost:3001/api/health`).

4. **Run automated tests, lint & typechecks:**
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

### Security, Efficiency & Accessibility Highlights
- **Security:** API key stays strictly server-side (`process.env.GEMINI_API_KEY`); `.env` is gitignored; Helmet HTTP security headers + Content Security Policy; Zod payload/MIME validation; control-character sanitization; per-IP rate limiting on `/api/analyze`.
- **Efficiency:** Client-side HTML5 Canvas image compression (`max 1280px`, JPEG 82%) before upload; strict JSON schema outputs (`temperature: 0.1`, minimal thinking mode, `maxOutputTokens: 1024`, 15s timeout); 5-minute SHA-256 response cache; lightweight repository (`< 1 MB`).
- **Accessibility & Multilingual Inclusion:** Skip-to-content link, semantic HTML landmarks, `aria-live="assertive"` triage announcements, Light/Dark glassy theme toggle, `Ctrl+Enter` keyboard submission, Web Speech API live dictation, browser microphone recording, 6-language output (`English`, `Hindi`, `Bengali`, `Tamil`, `Telugu`, `Marathi`), and localized Read-Aloud (`speechSynthesis`) playback.

---

## 4. Assumptions Made
- **Emergency Helpline Region:** Verified helplines default to Indian national emergency numbers (`112` ERSS, `108` Ambulance, `101` Fire, `100` Police, `1078` NDMA, `1800-11-6117` Poison Control, `1098` Childline) because the PromptWars hackathon targets Indian university builders; the safety disclaimer advises calling local emergency services if outside India.
- **Clinical Scope:** AegisBridge acts as a triage and decision-support bridge, not a licensed physician or replacement for emergency dispatchers.
- **Browser Capabilities:** Live voice dictation (`SpeechRecognition`) and audio recording (`MediaRecorder`) rely on modern Chromium/Edge/Firefox browser APIs; users on unsupported browsers can type, paste, or upload files directly.
