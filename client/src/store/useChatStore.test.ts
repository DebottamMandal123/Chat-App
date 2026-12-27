import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Message } from "./useChatStore";

const mockApiGet = vi.fn();
const mockApiPost = vi.fn();
const mockToast = vi.fn();

vi.mock("@/lib/api", () => ({
  default: {
    get: mockApiGet,
    post: mockApiPost,
  },
}));

vi.mock("@/lib/socket", () => ({
  getSocket: () => null,
}));

vi.mock("sonner", () => ({
  toast: mockToast,
}));

const makeMessage = (overrides: Partial<Message> = {}): Message => ({
  _id: "msg_1",
  clientMessageId: "client_1",
  senderId: "user_a",
  receiverId: "user_b",
  text: "hi",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

describe("useChatStore invariants", () => {
  beforeEach(() => {
    vi.resetModules();
    mockApiGet.mockReset();
    mockApiPost.mockReset();
    mockToast.mockReset();
  });

  it("returns an empty array when getMessages fails instead of undefined", async () => {
    mockApiGet.mockRejectedValueOnce(new Error("network down"));
    const { useChatStore } = await import("./useChatStore");

    const result = await useChatStore.getState().getMessages("user_b");
    expect(result).toEqual([]);
    expect(mockToast).toHaveBeenCalledTimes(1);
    expect(useChatStore.getState().isMessagesLoading).toBe(false);
  });

  it("ignores stale getMessages responses when switching conversations quickly", async () => {
    let resolveFirst!: (value: { data: Message[] }) => void;
    let resolveSecond!: (value: { data: Message[] }) => void;

    mockApiGet
      .mockReturnValueOnce(new Promise((resolve) => { resolveFirst = resolve; }))
      .mockReturnValueOnce(new Promise((resolve) => { resolveSecond = resolve; }));

    const { useChatStore } = await import("./useChatStore");
    const firstReq = useChatStore.getState().getMessages("alice");
    const secondReq = useChatStore.getState().getMessages("bob");

    resolveSecond({ data: [makeMessage({ _id: "bob_msg", text: "from bob" })] });
    await secondReq;

    resolveFirst({ data: [makeMessage({ _id: "alice_msg", text: "from alice" })] });
    await firstReq;

    expect(useChatStore.getState().messages.map((m) => m._id)).toEqual(["bob_msg"]);
  });

  it("deduplicates incoming messages matching _id or clientMessageId", async () => {
    const { mergeIncomingMessage } = await import("./useChatStore");
    const pending = makeMessage({ _id: "client_1", clientMessageId: "client_1", status: "sending" });
    const confirmed = makeMessage({ _id: "db_99", clientMessageId: "client_1", text: "hi" });

    const merged = mergeIncomingMessage([pending], confirmed);
    expect(merged).toHaveLength(1);
    expect(merged[0]._id).toBe("db_99");
    expect(merged[0].status).toBe("sent");

    const duplicateById = mergeIncomingMessage(merged, confirmed);
    expect(duplicateById).toHaveLength(1);

    const distinct = mergeIncomingMessage(
      merged,
      makeMessage({ _id: "db_100", clientMessageId: "client_2", text: "next" }),
    );
    expect(distinct).toHaveLength(2);
  });
});
