import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../helpars/catchAsync";
import sendResponse from "../../helpars/sendResponse";
import ApiError from "../../helpars/ApiError";
import config from "../../config";
import { verifyJwtToken } from "../../helpars/jwtHelpers";
import { AiService } from "./ai.service";
import { CopilotChatRequestSchema } from "./ai.types";
import { upload } from "../uploads/multer";

/** Multer middleware accepting up to 3 problem photos under field name `images` */
export const uploadDiagnosisImages = upload.array("images", 3);

const getStatus = catchAsync(async (_req: Request, res: Response) => {
  const result = AiService.getStatus();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "AI provider status fetched successfully",
    data: result,
  });
});

const diagnoseIssue = catchAsync(async (req: Request, res: Response) => {
  const files = ((req as any).files as Express.Multer.File[]) || [];
  const description =
    typeof req.body?.description === "string" ? req.body.description : undefined;
  const location =
    typeof req.body?.location === "string" ? req.body.location : undefined;

  const images = files
    .filter((f) => Boolean(f?.buffer))
    .map((f) => ({
      buffer: f.buffer,
      mimeType: f.mimetype || "image/jpeg",
      originalName: f.originalname,
    }));

  const result = await AiService.diagnoseIssue({
    images,
    description,
    location,
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Problem diagnosed successfully",
    data: result,
  });
});

const extractOptionalUserId = (req: Request): string | undefined => {
  try {
    const cookieToken = req.cookies?.accessToken;
    const authHeader = req.headers.authorization;
    const token =
      cookieToken ||
      (authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined);
    if (!token) return undefined;
    const verified = verifyJwtToken(token, config.jwt_access_secret);
    return typeof verified?.id === "string" ? verified.id : undefined;
  } catch {
    return undefined;
  }
};

const chatWithCopilot = catchAsync(async (req: Request, res: Response) => {
  const parsed = CopilotChatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Invalid chat payload";
    throw new ApiError(httpStatus.BAD_REQUEST, firstIssue);
  }

  const userId = extractOptionalUserId(req);
  const result = await AiService.chatWithCopilot(parsed.data, userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Copilot response generated successfully",
    data: result,
  });
});

export const AiController = {
  getStatus,
  diagnoseIssue,
  chatWithCopilot,
};
