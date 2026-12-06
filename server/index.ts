import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { createRateLimiter } from "./middleware/rateLimiter.js";
import { analyzeRequestSchema } from "./schemas/triageSchema.js";
import { analyzeIntake, getLastGeminiIssue, isGeminiConfigured } from "./services/geminiService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function buildCorsOptions(): cors.CorsOptions {
  const raw = process.env.CORS_ORIGINS?.trim();
  if (!raw) {
    return { origin: true, methods: ["GET", "POST"] };
  }
  const allowed = new Set(raw.split(",").map((s) => s.trim()).filter(Boolean));
  return {
    origin: (origin, cb) => {
      if (!origin || allowed.has(origin)) {
        cb(null, true);
        return;
      }
      cb(new Error("CORS origin denied"));
    },
    methods: ["GET", "POST"],
  };
}

/**
 * Builds the hardened Express application for both runtime serving and isolated HTTP tests.
 */
export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(
    helmet({
      referrerPolicy: { policy: "no-referrer" },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "blob:"],
          mediaSrc: ["'self'", "blob:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
    })
  );
  app.use(cors(buildCorsOptions()));
  app.use(express.json({ limit: "18mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      service: "AegisBridge",
      geminiConfigured: isGeminiConfigured(),
      apiIssue: getLastGeminiIssue(),
      model: process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite",
      timestamp: new Date().toISOString(),
    });
  });

  app.post("/api/analyze", createRateLimiter(), async (req: Request, res: Response) => {
    const parsed = analyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid input payload",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    try {
      const result = await analyzeIntake(parsed.data);
      return res.status(200).json(result);
    } catch (err) {
      console.error("Unexpected error in /api/analyze:", err);
      return res.status(500).json({
        error: "Unable to process triage request safely.",
      });
    }
  });

  const clientDist = path.resolve(__dirname, "../../dist");
  app.use(express.static(clientDist));
  app.get("*", (_req: Request, res: Response) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });

  // Safe JSON/origin error handler that never leaks stack traces to clients
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({ error: "Malformed JSON payload" });
    }
    if (err instanceof Error && err.message === "CORS origin denied") {
      return res.status(403).json({ error: "Origin not allowed" });
    }
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

const isEntryPoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isEntryPoint) {
  const port = Number(process.env.PORT) || 3001;
  const app = createApp();
  app.listen(port, "0.0.0.0", () => {
    console.log(
      `AegisBridge server running on http://0.0.0.0:${port} (Gemini live: ${isGeminiConfigured()})`
    );
  });
}
