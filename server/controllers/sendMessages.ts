import { Response } from "express";
import { CustomRequest } from "../types/CustomReqest";
import cloudinary from "../utils/cloudinary";
import { emitToUser } from "../socket/socket";
import { createDirectMessage, MessageAttachmentInput } from "../services/message.service";

export const sendMessages = async (req: CustomRequest, res: Response) => {
    try {
        const { text, image, clientMessageId, attachments } = req.body;
        const attachment = req.file;
        const senderId = req.user!.id;
        const receiverId = req.params.id;

        let imageURL: string | undefined;
        const attachmentInputs: MessageAttachmentInput[] = Array.isArray(attachments) ? attachments : [];

        if (image) {
            const uploadImage = cloudinary.uploader.upload(image);
            imageURL = (await uploadImage).secure_url;
        }

        if (attachment) {
            const dataUri = `data:${attachment.mimetype};base64,${attachment.buffer.toString("base64")}`;
            const uploadResult = await cloudinary.uploader.upload(dataUri, {
                resource_type: "auto",
                folder: "chat-app/messages"
            });

            attachmentInputs.push({
                type: attachment.mimetype.startsWith("image/") ? "IMAGE" : "FILE",
                url: uploadResult.secure_url,
                provider: "cloudinary",
                providerAssetId: uploadResult.public_id,
                resourceType: uploadResult.resource_type,
                format: uploadResult.format,
                sizeBytes: attachment.size,
                width: uploadResult.width,
                height: uploadResult.height,
                originalName: attachment.originalname,
                metadata: {
                    originalName: attachment.originalname,
                    mimeType: attachment.mimetype
                }
            });
        }

        if (imageURL) {
            attachmentInputs.push({
                type: "IMAGE",
                url: imageURL,
                provider: "cloudinary"
            });
        }

        const clientMessage = await createDirectMessage({
            senderId,
            receiverId,
            text,
            clientMessageId,
            attachments: attachmentInputs
        });
        emitToUser(receiverId, "message:new", clientMessage);

        res.status(201).json(clientMessage)
    }
    catch(err) {
        console.error("Error sending messages ", err);
        res.status(500).json({
            message: "Error sending messages"
        })
    }
}
