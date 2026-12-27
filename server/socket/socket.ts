import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import jwt, { JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";
import { createDirectMessage } from "../services/message.service";
import { socketSendMessageSchema, socketTypingSchema } from "../utils/validation";

let io: Server | null = null;

const onlineUsers = new Map<string, Set<string>>();

const getOnlineUserIds = () => Array.from(onlineUsers.keys());

const addOnlineUser = (userId: string, socketId: string) => {
  const sockets = onlineUsers.get(userId) ?? new Set<string>();
  sockets.add(socketId);
  onlineUsers.set(userId, sockets);
};

const removeOnlineUser = (userId: string, socketId: string) => {
  const sockets = onlineUsers.get(userId);

  if (!sockets) return;

  sockets.delete(socketId);

  if (sockets.size === 0) {
    onlineUsers.delete(userId);
  }
};

const getUserIdFromCookie = (cookieHeader?: string) => {
  if (!cookieHeader || !env.jwtSecretKey) return null;

  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((cookiePair) => {
      const [key, ...valueParts] = cookiePair.trim().split("=");
      return [key, decodeURIComponent(valueParts.join("="))];
    }),
  );
  const token = cookies.jwt;

  if (!token) return null;

  const decoded = jwt.verify(token, env.jwtSecretKey) as JwtPayload | string;
  return typeof decoded === "string" || typeof decoded.userID !== "string"
    ? null
    : decoded.userID;
};

export const initSocketServer = (httpServer: HttpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigin,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const userId = getUserIdFromCookie(socket.handshake.headers.cookie);

      if (!userId) {
        next(new Error("Unauthorized"));
        return;
      }

      socket.data.userId = userId;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string;

    addOnlineUser(userId, socket.id);
    socket.join(`user:${userId}`);
    io?.emit("presence:online-users", getOnlineUserIds());

    socket.on("typing:start", (payload: unknown) => {
      const parsed = socketTypingSchema.safeParse(payload);
      if (!parsed.success) return;
      socket.to(`user:${parsed.data.receiverId}`).emit("typing:start", { senderId: userId });
    });

    socket.on("typing:stop", (payload: unknown) => {
      const parsed = socketTypingSchema.safeParse(payload);
      if (!parsed.success) return;
      socket.to(`user:${parsed.data.receiverId}`).emit("typing:stop", { senderId: userId });
    });

    socket.on("message:send", async (payload: unknown, ack?: (response: unknown) => void) => {
      const parsed = socketSendMessageSchema.safeParse(payload);

      if (!parsed.success) {
        ack?.({
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Invalid message payload",
        });
        return;
      }

      try {
        const message = await createDirectMessage({
          senderId: userId,
          receiverId: parsed.data.receiverId,
          text: parsed.data.text,
          clientMessageId: parsed.data.clientMessageId,
          attachments: parsed.data.attachments,
        });

        ack?.({ ok: true, message });
        socket.to(`user:${parsed.data.receiverId}`).emit("message:new", message);
      } catch (error) {
        ack?.({
          ok: false,
          error: error instanceof Error ? error.message : "Unable to send message",
        });
      }
    });

    socket.on("disconnect", () => {
      removeOnlineUser(userId, socket.id);
      io?.emit("presence:online-users", getOnlineUserIds());
    });
  });

  return io;
};

export const emitToUser = (userId: string, event: string, payload: unknown) => {
  io?.to(`user:${userId}`).emit(event, payload);
};
