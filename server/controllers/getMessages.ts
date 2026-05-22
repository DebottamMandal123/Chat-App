import { Response } from "express";
import { CustomRequest } from "../types/CustomReqest";
import { prisma } from "../db/prisma";
import { toClientMessage } from "../utils/apiMappers";
import { findDirectConversation } from "../services/conversation.service";

export const getMessages = async (req: CustomRequest, res: Response) => {
    try {
        const senderId = req.user!.id;
        const receiverId = req.params.id;

        const conversation = await findDirectConversation(senderId, receiverId);

        if (!conversation) {
            res.status(200).json([]);
            return;
        }

        const messages = await prisma.message.findMany({
            where: {
                conversationId: conversation.id
            },
            orderBy: {
                createdAt: "desc"
            },
            take: 50,
            include: {
                attachments: true,
                conversation: {
                    include: {
                        members: true
                    }
                }
            }
        })

        res.status(200).json(messages.reverse().map((message: any) => toClientMessage(message, senderId)));
    }
    catch(err) {
        console.error("Error fetching the messages between users ", err);
        res.status(500).json({
            message: "Error fetching the messages between users"
        })
    }
}
