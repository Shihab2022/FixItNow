import express from "express";
import { AiController, uploadDiagnosisImages } from "./ai.controller";
import { aiChatLimiter, aiLimiter } from "../../utils/rateLimit";

const router = express.Router();

router.get("/status", AiController.getStatus);
router.post(
  "/diagnose",
  aiLimiter,
  uploadDiagnosisImages,
  AiController.diagnoseIssue,
);
router.post("/chat", aiChatLimiter, AiController.chatWithCopilot);
router.post(
  "/bilingual/normalize",
  aiLimiter,
  AiController.normalizeBilingualQuery,
);
router.post(
  "/bilingual/job-assist",
  aiLimiter,
  AiController.assistBilingualJob,
);
router.post(
  "/bilingual/translate",
  aiLimiter,
  AiController.translateBilingualText,
);

export const AiRouter = router;
