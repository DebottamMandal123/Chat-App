import { describe, expect, it } from "vitest";
import { normalizePhoneNumber, normalizePhoneNumbers } from "../utils/phone";

describe("phone utilities", () => {
  it("strips spaces, dashes, and parentheses while keeping leading plus", () => {
    expect(normalizePhoneNumber("+91 (987) 654-3210")).toBe("+919876543210");
  });

  it("removes empty strings and deduplicates normalized phone numbers", () => {
    expect(
      normalizePhoneNumbers(["+91 98765 43210", "+91-98765-43210", "   ", ""]),
    ).toEqual(["+919876543210"]);
  });
});
