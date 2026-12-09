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

export const AiRouter = router;
