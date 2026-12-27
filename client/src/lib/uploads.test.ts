import { describe, expect, it } from "vitest";
import {
  isSafeHttpUrl,
  MAX_ATTACHMENT_BYTES,
  MAX_PROFILE_BYTES,
  validateAttachmentFile,
  validateProfileImageFile,
} from "./uploads";

const makeFile = (type: string, size: number) =>
  ({ type, size, name: "test-file" }) as File;

describe("upload and URL safety helpers", () => {
  it("allows only http and https URLs", () => {
    expect(isSafeHttpUrl("https://res.cloudinary.com/demo/image.png")).toBe(true);
    expect(isSafeHttpUrl("http://localhost:5000/file.pdf")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpUrl(undefined)).toBe(false);
  });

  it("validates message attachment MIME type and size", () => {
    expect(validateAttachmentFile(makeFile("image/png", 1024))).toBeNull();
    expect(validateAttachmentFile(makeFile("application/pdf", MAX_ATTACHMENT_BYTES))).toBeNull();
    expect(validateAttachmentFile(makeFile("application/x-msdownload", 100))).toContain(
      "Unsupported file type",
    );
    expect(validateAttachmentFile(makeFile("image/png", MAX_ATTACHMENT_BYTES + 1))).toContain(
      "10 MB",
    );
  });

  it("validates profile image MIME type and size", () => {
    expect(validateProfileImageFile(makeFile("image/webp", 500))).toBeNull();
    expect(validateProfileImageFile(makeFile("application/pdf", 500))).toContain(
      "Only image files",
    );
    expect(validateProfileImageFile(makeFile("image/jpeg", MAX_PROFILE_BYTES + 1))).toContain(
      "5 MB",
    );
  });
});
