import http from "http";
import type { AddressInfo } from "net";
import jwt from "jsonwebtoken";
import { io as createClient, type Socket as ClientSocket } from "socket.io-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const JWT_SECRET = "socket-unit-test-secret";

const connectSocket = (port: number, cookie?: string) =>
  createClient(`http://127.0.0.1:${port}`, {
    transports: ["websocket"],
    reconnection: false,
    extraHeaders: cookie ? { Cookie: cookie } : undefined,
  });

const waitForConnectError = (socket: ClientSocket) =>
  new Promise<Error>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out waiting for connect_error")), 4000);
    socket.once("connect_error", (err) => {
      clearTimeout(timer);
      resolve(err);
    });
    socket.once("connect", () => {
      clearTimeout(timer);
      reject(new Error("Expected connection to fail"));
    });
  });

const waitForConnect = (socket: ClientSocket) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out waiting for connect")), 4000);
    socket.once("connect", () => {
      clearTimeout(timer);
      resolve();
    });
    socket.once("connect_error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });

describe("Socket.IO auth and payload guards", () => {
  let httpServer: http.Server | null = null;
  let port = 0;
  let activeSockets: ClientSocket[] = [];

  beforeEach(async () => {
    process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
    process.env.JWT_SECRET_KEY = JWT_SECRET;
    vi.resetModules();

    const { initSocketServer } = await import("../socket/socket");
    httpServer = http.createServer();
    initSocketServer(httpServer);

    await new Promise<void>((resolve) => {
      httpServer!.listen(0, "127.0.0.1", () => resolve());
    });
    port = (httpServer.address() as AddressInfo).port;
    activeSockets = [];
  });

  afterEach(async () => {
    for (const socket of activeSockets) {
      socket.disconnect();
    }
    if (httpServer) {
      await new Promise<void>((resolve) => httpServer!.close(() => resolve()));
      httpServer = null;
    }
  });

  it("rejects socket handshake when cookie is missing or invalid", async () => {
    const missing = connectSocket(port);
    activeSockets.push(missing);
    const missingErr = await waitForConnectError(missing);
    expect(missingErr.message).toBe("Unauthorized");

    const invalid = connectSocket(port, "jwt=not-a-valid-token");
    activeSockets.push(invalid);
    const invalidErr = await waitForConnectError(invalid);
    expect(invalidErr.message).toBe("Unauthorized");
  });

  it("accepts valid JWT, ignores malformed typing events, and rejects invalid message:send via ack", async () => {
    const token = jwt.sign({ userID: "user_1" }, JWT_SECRET, { expiresIn: "1h" });
    const socket = connectSocket(port, `jwt=${token}`);
    activeSockets.push(socket);
    await waitForConnect(socket);

    socket.emit("typing:start", null);
    socket.emit("typing:stop", { receiverId: "" });

    const ack = await socket.timeout(3000).emitWithAck("message:send", {
      receiverId: "",
      text: "hello",
    });

    expect(ack.ok).toBe(false);
    expect(typeof ack.error).toBe("string");
  });
});
