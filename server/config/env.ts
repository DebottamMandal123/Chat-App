import dotenv from "dotenv";

dotenv.config();

const toNumber = (value: string | undefined, fallback: number) => {
  if (!value) return fallback;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: toNumber(process.env.PORT, 5000),
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  databaseUrl: process.env.DATABASE_URL,
  jwtSecretKey: process.env.JWT_SECRET_KEY,
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  giphyApiKey: process.env.GIPHY_API_KEY,
  redisUrl: process.env.REDIS_URL,
};

export const isProduction = env.nodeEnv === "production";

export const assertRequiredEnv = () => {
  const missing: string[] = [];

  if (!env.databaseUrl?.trim()) missing.push("DATABASE_URL");
  if (!env.jwtSecretKey?.trim()) missing.push("JWT_SECRET_KEY");

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
};

export const requireCloudinaryEnv = () => {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  const missing: string[] = [];

  if (!cloudName?.trim()) missing.push("CLOUDINARY_CLOUD_NAME");
  if (!apiKey?.trim()) missing.push("CLOUDINARY_API_KEY");
  if (!apiSecret?.trim()) missing.push("CLOUDINARY_API_SECRET");

  if (missing.length > 0) {
    throw new Error(`Missing Cloudinary environment variables: ${missing.join(", ")}`);
  }

  return {
    cloudName: cloudName!,
    apiKey: apiKey!,
    apiSecret: apiSecret!,
  };
};
