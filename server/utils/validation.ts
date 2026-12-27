import { z } from "zod";

const nonEmptyId = z.string().trim().min(1, "ID is required").max(128);

export const signupSchema = z
  .object({
    email: z.string().trim().email("Valid email is required").max(254),
    fullName: z.string().trim().min(1, "Full name is required").max(120),
    phoneNumber: z.string().trim().max(32).optional(),
    password: z.string().min(6, "Password must be at least 6 characters").max(128),
    confirmPassword: z.string().min(1, "Confirm password is required").max(128),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match, please try again",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(254),
  password: z.string().min(1, "Password is required").max(128),
});

export const contactLookupSchema = z.object({
  phoneNumbers: z.array(z.string().trim().min(1).max(32)).min(1).max(200),
});

export const attachmentSchema = z.object({
  type: z.enum(["IMAGE", "GIF", "FILE"]),
  url: z
    .string()
    .url("Attachment URL must be a valid URL")
    .refine(
      (url) => url.startsWith("https://") || url.startsWith("http://"),
      "Attachment URL must use http or https",
    ),
  provider: z.string().trim().min(1).max(64),
  providerAssetId: z.string().trim().max(256).optional(),
  format: z.string().trim().max(32).optional(),
  resourceType: z.string().trim().max(32).optional(),
  originalName: z.string().trim().max(255).optional(),
  width: z.number().int().positive().max(20000).optional(),
  height: z.number().int().positive().max(20000).optional(),
  sizeBytes: z.number().int().nonnegative().max(100 * 1024 * 1024).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const sendMessageBodySchema = z.object({
  text: z.string().max(5000).optional(),
  image: z.string().max(15 * 1024 * 1024).optional(),
  clientMessageId: z.string().trim().min(1).max(128).optional(),
  attachments: z.array(attachmentSchema).max(10).optional(),
});

export const socketTypingSchema = z.object({
  receiverId: nonEmptyId,
});

export const socketSendMessageSchema = z.object({
  receiverId: nonEmptyId,
  text: z.string().max(5000).optional(),
  clientMessageId: z.string().trim().min(1).max(128).optional(),
  attachments: z.array(attachmentSchema).max(10).optional(),
});

export const receiverIdParamSchema = z.object({
  id: nonEmptyId,
});
