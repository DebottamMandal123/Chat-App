import { describe, expect, it } from "vitest";
import {
  attachmentSchema,
  contactLookupSchema,
  signupSchema,
  socketSendMessageSchema,
  socketTypingSchema,
} from "../utils/validation";

describe("validation schemas", () => {
  it("rejects signup when passwords do not match or email is invalid", () => {
    const mismatch = signupSchema.safeParse({
      email: "a@b.com",
      fullName: "Alice",
      password: "password123",
      confirmPassword: "different",
    });
    expect(mismatch.success).toBe(false);

    const badEmail = signupSchema.safeParse({
      email: "not-an-email",
      fullName: "Alice",
      password: "password123",
      confirmPassword: "password123",
    });
    expect(badEmail.success).toBe(false);
  });

  it("rejects unsafe javascript: attachment URLs", () => {
    const result = attachmentSchema.safeParse({
      type: "IMAGE",
      url: "javascript:alert(1)",
      provider: "cloudinary",
    });
    expect(result.success).toBe(false);
  });

  it("rejects null or empty Socket.IO payloads without throwing", () => {
    expect(socketTypingSchema.safeParse(null).success).toBe(false);
    expect(socketTypingSchema.safeParse({}).success).toBe(false);
    expect(socketTypingSchema.safeParse({ receiverId: "user_1" }).success).toBe(true);

    expect(socketSendMessageSchema.safeParse(undefined).success).toBe(false);
    expect(
      socketSendMessageSchema.safeParse({
        receiverId: "user_2",
        text: "hello",
        clientMessageId: "uuid-1",
      }).success,
    ).toBe(true);
  });

  it("requires at least one phone number for contact lookup", () => {
    expect(contactLookupSchema.safeParse({ phoneNumbers: [] }).success).toBe(false);
    expect(contactLookupSchema.safeParse({}).success).toBe(false);
    expect(contactLookupSchema.safeParse({ phoneNumbers: ["+919876543210"] }).success).toBe(true);
  });
});
