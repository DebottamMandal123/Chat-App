import { Response } from "express";
import cloudinary from "../utils/cloudinary";
import { CustomRequest } from "../types/CustomReqest";
import { requireCloudinaryEnv } from "../config/env";

export const createUploadSignature = async (_req: CustomRequest, res: Response) => {
  try {
    const { cloudName, apiKey, apiSecret } = requireCloudinaryEnv();
    const timestamp = Math.round(Date.now() / 1000);
    const folder = "chat-app/messages";

    const signature = cloudinary.utils.api_sign_request(
      {
        timestamp,
        folder,
      },
      apiSecret,
    );

    res.status(200).json({
      cloudName,
      apiKey,
      timestamp,
      folder,
      signature,
    });
  } catch (err) {
    console.error("Error creating upload signature:", err);
    res.status(500).json({
      message: "Upload service is not configured",
    });
  }
};
