import api from "@/lib/api";

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_PROFILE_BYTES = 5 * 1024 * 1024;

export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
  "text/plain",
]);

export const isSafeHttpUrl = (url: string | undefined): url is string => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

export const validateAttachmentFile = (file: File): string | null => {
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(file.type)) {
    return `Unsupported file type: ${file.type || "unknown"}`;
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return "File size must be 10 MB or smaller";
  }
  return null;
};

export const validateProfileImageFile = (file: File): string | null => {
  if (!file.type.startsWith("image/")) {
    return "Only image files are allowed for profile pictures";
  }
  if (file.size > MAX_PROFILE_BYTES) {
    return "Profile picture must be 5 MB or smaller";
  }
  return null;
};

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
  const validationError = validateAttachmentFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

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
