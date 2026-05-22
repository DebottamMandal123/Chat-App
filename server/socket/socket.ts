import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import jwt, { JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";
import { createDirectMessage, MessageAttachmentInput } from "../services/message.service";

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

  const decoded = jwt.verify(token, env.jwtSecretKey) as JwtPayload;
  return typeof decoded === "string" ? null : decoded.userID;
};

type SendMessagePayload = {
  receiverId?: string;
  text?: string;
  clientMessageId?: string;
  attachments?: MessageAttachmentInput[];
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

    socket.on("typing:start", ({ receiverId }: { receiverId?: string }) => {
      if (!receiverId) return;
      socket.to(`user:${receiverId}`).emit("typing:start", { senderId: userId });
    });

    socket.on("typing:stop", ({ receiverId }: { receiverId?: string }) => {
      if (!receiverId) return;
      socket.to(`user:${receiverId}`).emit("typing:stop", { senderId: userId });
    });

    socket.on("message:send", async (payload: SendMessagePayload, ack?: (response: unknown) => void) => {
      try {
        if (!payload.receiverId) {
          ack?.({ ok: false, error: "Receiver is required" });
          return;
        }

        const message = await createDirectMessage({
          senderId: userId,
          receiverId: payload.receiverId,
          text: payload.text,
          clientMessageId: payload.clientMessageId,
          attachments: payload.attachments,
        });

        ack?.({ ok: true, message });
        socket.to(`user:${payload.receiverId}`).emit("message:new", message);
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
