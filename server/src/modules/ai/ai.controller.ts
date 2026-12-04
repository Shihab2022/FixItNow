import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../helpars/catchAsync";
import sendResponse from "../../helpars/sendResponse";
import { AiService } from "./ai.service";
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

export const AiController = {
  getStatus,
  diagnoseIssue,
};
