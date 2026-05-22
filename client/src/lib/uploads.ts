import api from "@/lib/api";

export type UploadedAttachment = {
  type: "IMAGE" | "FILE";
  url: string;
  provider: "cloudinary";
  providerAssetId: string;
  format?: string;
  resourceType?: string;
  originalName: string;
  width?: number;
  height?: number;
  sizeBytes: number;
};

type CloudinarySignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
};

type CloudinaryUploadResponse = {
  secure_url: string;
  public_id: string;
  format?: string;
  resource_type?: string;
  width?: number;
  height?: number;
  bytes: number;
};

export const uploadToCloudinary = async (file: File): Promise<UploadedAttachment> => {
  const signatureResponse = await api.post<CloudinarySignature>("/message/upload-signature");
  const signature = signatureResponse.data;

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signature.apiKey);
  formData.append("timestamp", String(signature.timestamp));
  formData.append("folder", signature.folder);
  formData.append("signature", signature.signature);

  const uploadResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${signature.cloudName}/auto/upload`,
    {
      method: "POST",
      body: formData,
    },
  );

  if (!uploadResponse.ok) {
    throw new Error("Cloudinary upload failed");
  }

  const uploaded = (await uploadResponse.json()) as CloudinaryUploadResponse;

  return {
    type: file.type.startsWith("image/") ? "IMAGE" : "FILE",
    url: uploaded.secure_url,
    provider: "cloudinary",
    providerAssetId: uploaded.public_id,
    format: uploaded.format,
    resourceType: uploaded.resource_type,
    originalName: file.name,
    width: uploaded.width,
    height: uploaded.height,
    sizeBytes: uploaded.bytes,
  };
};
