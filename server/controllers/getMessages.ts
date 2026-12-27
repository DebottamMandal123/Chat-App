import { Response } from "express";
import { CustomRequest } from "../types/CustomReqest";
import { prisma } from "../db/prisma";
import { toClientMessage } from "../utils/apiMappers";
import { findDirectConversation } from "../services/conversation.service";
import { receiverIdParamSchema } from "../utils/validation";

export const getMessages = async (req: CustomRequest, res: Response) => {
  try {
    const paramParsed = receiverIdParamSchema.safeParse(req.params);
    if (!paramParsed.success) {
      res.status(400).json({ message: "Valid receiver ID is required" });
      return;
    }

    const senderId = req.user!.id;
    const receiverId = paramParsed.data.id;

    const conversation = await findDirectConversation(senderId, receiverId);

    if (!conversation) {
      res.status(200).json([]);
      return;
    }

    const messages = await prisma.message.findMany({
      where: {
        conversationId: conversation.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
      include: {
        attachments: true,
        conversation: {
          include: {
            members: true,
          },
        },
      },
    });

    res.status(200).json(messages.reverse().map((message) => toClientMessage(message, senderId)));
  } catch (err) {
    console.error("Error fetching the messages between users ", err);
    res.status(500).json({
      message: "Error fetching the messages between users",
    });
  }
};
