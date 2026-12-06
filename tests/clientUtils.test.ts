import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SUPPORTED_LANGUAGES } from "../shared/constants.js";
import { analyzeRequestSchema } from "../server/schemas/triageSchema.js";
import { DEMO_SCENARIOS } from "../src/data/scenarios.js";
import { getUiStrings } from "../src/utils/uiTranslations.js";

describe("UI translations & scenario integrity", () => {
  it("provides localized UI strings and speech codes for every supported language", () => {
    for (const lang of SUPPORTED_LANGUAGES) {
      const strings = getUiStrings(lang);
      assert.ok(strings.urgencyLabels.CRITICAL.length > 0);
      assert.ok(strings.whatToDo.length > 0);
      assert.ok(strings.doNotDo.length > 0);
      assert.ok(strings.speechLang.endsWith("-IN"));
    }

    assert.equal(getUiStrings("UnknownLang").whatToDo, getUiStrings("English").whatToDo);
  });

  it("ensures all preset scenarios pass backend request validation", () => {
    assert.ok(DEMO_SCENARIOS.length >= 3);
    for (const scenario of DEMO_SCENARIOS) {
      const parsed = analyzeRequestSchema.safeParse({
        rawText: scenario.rawText,
        location: scenario.location,
        vulnerabilities: scenario.vulnerabilities,
        attachments: [],
        preferredLanguage: "English",
      });
      assert.equal(parsed.success, true, `Scenario ${scenario.id} failed schema check`);
    }
  });
});
