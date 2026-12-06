import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../server/index.js";

describe("AegisBridge API endpoints", () => {
  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
  });

  it("GET /api/health returns service status and security headers without leaking secrets", async () => {
    const app = createApp();
    const res = await request(app).get("/api/health");

    assert.equal(res.status, 200);
    assert.equal(res.body.status, "ok");
    assert.equal(res.body.service, "AegisBridge");
    assert.equal(res.body.geminiConfigured, false);
    assert.ok(res.headers["content-security-policy"]);
    assert.ok(!JSON.stringify(res.body).includes("AIza"));
  });

  it("POST /api/analyze rejects empty payloads with HTTP 400", async () => {
    const app = createApp();
    const res = await request(app).post("/api/analyze").send({
      rawText: "",
      vulnerabilities: [],
      attachments: [],
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.error, "Invalid input payload");
  });

  it("POST /api/analyze rejects oversized text payloads with HTTP 400", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/api/analyze")
      .send({
        rawText: "a".repeat(12_500),
        vulnerabilities: [],
        attachments: [],
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.error, "Invalid input payload");
  });

  it("POST /api/analyze converts messy medical input into structured verified plan", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/api/analyze")
      .send({
        rawText:
          "Dad diabetic on metformin, sudden chest pain and shortness of breath in Kolkata.",
        location: "Kolkata",
        vulnerabilities: ["elderly", "chronic_illness"],
        attachments: [],
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.engineMode, "local-fallback");
    assert.equal(res.body.urgency, "CRITICAL");
    assert.ok(res.body.immediateActions.length > 0);
    assert.ok(res.body.helplines.length > 0);
    assert.ok(String(res.body.sosDispatchCard).includes("CRITICAL"));
    assert.ok(res.body.verificationAudit.checksPassed.length > 0);
  });

  it("POST /api/analyze honors preferredLanguage end-to-end", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/api/analyze")
      .send({
        rawText: "Flash flood water rising on ground floor.",
        location: "Mumbai",
        vulnerabilities: ["elderly"],
        attachments: [],
        preferredLanguage: "Hindi",
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.urgency, "CRITICAL");
    assert.ok(String(res.body.situationSummary).includes("खतरे"));
    assert.ok(String(res.body.sosDispatchCard).includes("तुरंत मदद"));
  });

  it("POST /api/analyze enforces rate limiting with HTTP 429 after threshold", async () => {
    const app = createApp();
    let lastStatus = 200;
    for (let i = 0; i < 32; i += 1) {
      const res = await request(app).post("/api/analyze").send({
        rawText: "Mild headache",
        vulnerabilities: [],
        attachments: [],
      });
      lastStatus = res.status;
      if (lastStatus === 429) break;
    }
    assert.equal(lastStatus, 429);
  });
});
