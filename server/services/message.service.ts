import { prisma } from "../db/prisma";
import { toClientMessage } from "../utils/apiMappers";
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

export const createDirectMessage = async ({
  senderId,
  receiverId,
  text,
  clientMessageId,
  attachments = [],
}: CreateDirectMessageInput) => {
  if (!text?.trim() && attachments.length === 0) {
    throw new Error("Message text or attachment is required");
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
    throw new Error("Receiver not found");
  }

  if (clientMessageId) {
    const existingMessage = await (prisma.message as any).findUnique({
      where: {
        clientMessageId,
      },
      include: {
        attachments: true,
        conversation: {
          include: {
            members: true,
          },
        },
      },
    });

    if (existingMessage) {
      return toClientMessage(existingMessage as any, senderId);
    }
  }

  const conversation = await findOrCreateDirectConversation(senderId, receiverId);

  const newMessage = await (prisma.message as any).create({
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
              metadata: attachment.metadata,
            })) as any,
          }
        : undefined,
    },
    include: {
      attachments: true,
      conversation: {
        include: {
          members: true,
        },
      },
    },
  });

  await prisma.conversation.update({
    where: {
      id: conversation.id,
    },
    data: {
      updatedAt: new Date(),
    },
  });

  return toClientMessage(newMessage as any, senderId);
};
