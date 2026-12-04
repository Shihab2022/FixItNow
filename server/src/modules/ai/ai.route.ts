import express from "express";
import { AiController, uploadDiagnosisImages } from "./ai.controller";
import { aiLimiter } from "../../utils/rateLimit";

const router = express.Router();

router.get("/status", AiController.getStatus);
router.post(
  "/diagnose",
  aiLimiter,
  uploadDiagnosisImages,
  AiController.diagnoseIssue,
);

export const AiRouter = router;
