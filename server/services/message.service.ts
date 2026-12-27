import type { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import { toClientMessage } from "../utils/apiMappers";
import { AppError, isPrismaUniqueViolation } from "../utils/errors";
import { findOrCreateDirectConversation } from "./conversation.service";

export type MessageAttachmentInput = {
  type: "IMAGE" | "GIF" | "FILE";
  url: string;
  provider: string;
  providerAssetId?: string;
  format?: string;
  resourceType?: string;
  originalName?: string;
  width?: number;
  height?: number;
  sizeBytes?: number;
  metadata?: Record<string, unknown>;
};

type CreateDirectMessageInput = {
  senderId: string;
  receiverId: string;
  text?: string;
  clientMessageId?: string;
  attachments?: MessageAttachmentInput[];
};

const messageInclude = {
  attachments: true,
  conversation: {
    include: {
      members: true,
    },
  },
} satisfies Prisma.MessageInclude;

const findMessageByClientId = (clientMessageId: string) =>
  prisma.message.findUnique({
    where: { clientMessageId },
    include: messageInclude,
  });

const ensureOwnership = (existingSenderId: string, senderId: string) => {
  if (existingSenderId !== senderId) {
    throw new AppError(409, "clientMessageId already belongs to another user");
  }
};

export const createDirectMessage = async ({
  senderId,
  receiverId,
  text,
  clientMessageId,
  attachments = [],
}: CreateDirectMessageInput) => {
  if (!text?.trim() && attachments.length === 0) {
    throw new AppError(400, "Message text or attachment is required");
  }

  const receiver = await prisma.user.findUnique({
    where: {
      id: receiverId,
    },
    select: {
      id: true,
    },
  });

  if (!receiver) {
    throw new AppError(404, "Receiver not found");
  }

  if (clientMessageId) {
    const existingMessage = await findMessageByClientId(clientMessageId);

    if (existingMessage) {
      ensureOwnership(existingMessage.senderId, senderId);
      return toClientMessage(existingMessage, senderId);
    }
  }

  const conversation = await findOrCreateDirectConversation(senderId, receiverId);

  let newMessage;
  try {
    newMessage = await prisma.message.create({
      data: {
        clientMessageId,
        conversationId: conversation.id,
        senderId,
        text: text?.trim() || null,
        attachments: attachments.length
          ? {
              create: attachments.map((attachment) => ({
                type: attachment.type,
                url: attachment.url,
                provider: attachment.provider,
                providerAssetId: attachment.providerAssetId,
                format: attachment.format,
                resourceType: attachment.resourceType,
                originalName: attachment.originalName,
                width: attachment.width,
                height: attachment.height,
                sizeBytes: attachment.sizeBytes,
                metadata: attachment.metadata as Prisma.InputJsonValue | undefined,
              })),
            }
          : undefined,
      },
      include: messageInclude,
    });
  } catch (err) {
    if (clientMessageId && isPrismaUniqueViolation(err)) {
      const existingMessage = await findMessageByClientId(clientMessageId);
      if (existingMessage) {
        ensureOwnership(existingMessage.senderId, senderId);
        return toClientMessage(existingMessage, senderId);
      }
    }
    throw err;
  }

  await prisma.conversation.update({
    where: {
      id: conversation.id,
    },
    data: {
      updatedAt: new Date(),
    },
  });

  return toClientMessage(newMessage, senderId);
};
