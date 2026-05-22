import { Response } from "express";
import cloudinary from "../utils/cloudinary";
import { CustomRequest } from "../types/CustomReqest";

export const createUploadSignature = async (req: CustomRequest, res: Response) => {
  const timestamp = Math.round(Date.now() / 1000);
  const folder = "chat-app/messages";

  const signature = cloudinary.utils.api_sign_request(
    {
      timestamp,
      folder,
    },
    process.env.CLOUDINARY_API_SECRET || "",
  );

  res.status(200).json({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    timestamp,
    folder,
    signature,
  });
};
