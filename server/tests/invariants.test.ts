import { describe, expect, it, vi, beforeEach } from "vitest";
import jwt from "jsonwebtoken";
import request from "supertest";

const mockUserFindUnique = vi.fn();
const mockMessageFindUnique = vi.fn();
const mockMessageCreate = vi.fn();
const mockConversationFindUnique = vi.fn();
const mockConversationCreate = vi.fn();
const mockConversationUpdate = vi.fn();

vi.mock("../db/prisma", () => ({
  prisma: {
    user: {
      findUnique: mockUserFindUnique,
    },
    message: {
      findUnique: mockMessageFindUnique,
      create: mockMessageCreate,
    },
    conversation: {
      findUnique: mockConversationFindUnique,
      create: mockConversationCreate,
      update: mockConversationUpdate,
    },
  },
}));

describe("auth, health, and message invariants", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
    process.env.JWT_SECRET_KEY = "unit-test-secret";
    vi.resetModules();
    mockUserFindUnique.mockReset();
    mockMessageFindUnique.mockReset();
    mockMessageCreate.mockReset();
    mockConversationFindUnique.mockReset();
    mockConversationCreate.mockReset();
    mockConversationUpdate.mockReset();
  });

  it("returns 200 ok on /health with hardening headers and 404 JSON on unknown routes", async () => {
    const { createApp } = await import("../app");
    const app = createApp();
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("DENY");

    const notFound = await request(app).get("/api/does-not-exist");
    expect(notFound.status).toBe(404);
    expect(notFound.body).toEqual({ message: "Route not found" });
  });

  it("strips phoneNumber from directory user responses", async () => {
    const { toDirectoryUser } = await import("../utils/apiMappers");
    const now = new Date("2026-01-01T00:00:00.000Z");
    const result = toDirectoryUser({
      id: "u1",
      email: "a@example.com",
      fullName: "Alice",
      profilePic: null,
      createdAt: now,
      updatedAt: now,
    });
    expect(result.phoneNumber).toBe("");
    expect(result.email).toBe("a@example.com");
  });

  it("returns 401 when auth cookie is missing", async () => {
    const { createApp } = await import("../app");
    const res = await request(createApp()).get("/api/auth/check");
    expect(res.status).toBe(401);
  });

  it("returns 401 when JWT cookie is invalid or expired", async () => {
    const { createApp } = await import("../app");
    const app = createApp();

    const invalidRes = await request(app)
      .get("/api/auth/check")
      .set("Cookie", ["jwt=not-a-valid-jwt"]);
    expect(invalidRes.status).toBe(401);

    const expiredToken = jwt.sign({ userID: "user_1" }, "unit-test-secret", {
      expiresIn: -10,
    });
    const expiredRes = await request(app)
      .get("/api/auth/check")
      .set("Cookie", [`jwt=${expiredToken}`]);
    expect(expiredRes.status).toBe(401);
  });

  it("rejects signup with invalid payload before touching the DB", async () => {
    const { createApp } = await import("../app");
    const res = await request(createApp()).post("/api/auth/signup").send({
      email: "bad",
      fullName: "",
      password: "123",
      confirmPassword: "456",
    });
    expect(res.status).toBe(400);
    expect(mockUserFindUnique).not.toHaveBeenCalled();
  });

  it("returns 409 instead of leaking another user's message on clientMessageId collision", async () => {
    const { createDirectMessage } = await import("../services/message.service");

    mockUserFindUnique.mockResolvedValue({ id: "receiver_1" });
    mockMessageFindUnique.mockResolvedValue({
      id: "msg_secret",
      clientMessageId: "shared-uuid",
      senderId: "victim_user",
      text: "private message",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      conversation: { members: [{ userId: "victim_user" }, { userId: "receiver_1" }] },
      attachments: [],
    });

    await expect(
      createDirectMessage({
        senderId: "attacker_user",
        receiverId: "receiver_1",
        text: "probe",
        clientMessageId: "shared-uuid",
      }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("recovers cleanly on P2002 race when creating a direct conversation", async () => {
    const { findOrCreateDirectConversation } = await import("../services/conversation.service");
    const createdConvo = {
      id: "convo_1",
      directKey: "a:b",
      members: [{ userId: "a" }, { userId: "b" }],
    };

    mockConversationFindUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(createdConvo);
    mockConversationCreate.mockRejectedValueOnce({ code: "P2002" });

    const result = await findOrCreateDirectConversation("b", "a");
    expect(result).toEqual(createdConvo);
  });

  it("returns the existing message idempotently on P2002 race for same sender", async () => {
    const { createDirectMessage } = await import("../services/message.service");
    const now = new Date("2026-01-01T00:00:00.000Z");
    const storedMessage = {
      id: "msg_1",
      clientMessageId: "retry-uuid",
      senderId: "sender_1",
      text: "hi",
      createdAt: now,
      updatedAt: now,
      conversation: { members: [{ userId: "sender_1" }, { userId: "receiver_1" }] },
      attachments: [],
    };

    mockUserFindUnique.mockResolvedValue({ id: "receiver_1" });
    mockMessageFindUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(storedMessage);
    mockConversationFindUnique.mockResolvedValue({
      id: "convo_1",
      directKey: "receiver_1:sender_1",
      members: [{ userId: "sender_1" }, { userId: "receiver_1" }],
    });
    mockMessageCreate.mockRejectedValueOnce({ code: "P2002" });

    const result = await createDirectMessage({
      senderId: "sender_1",
      receiverId: "receiver_1",
      text: "hi",
      clientMessageId: "retry-uuid",
    });

    expect(result._id).toBe("msg_1");
    expect(result.clientMessageId).toBe("retry-uuid");
  });
});
