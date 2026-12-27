import { Response } from "express";
import { CustomRequest } from "../types/CustomReqest";
import cloudinary from "../utils/cloudinary";
import { emitToUser } from "../socket/socket";
import { createDirectMessage, MessageAttachmentInput } from "../services/message.service";
import { AppError } from "../utils/errors";
import { receiverIdParamSchema, sendMessageBodySchema } from "../utils/validation";

export const sendMessages = async (req: CustomRequest, res: Response) => {
  try {
    const paramParsed = receiverIdParamSchema.safeParse(req.params);
    if (!paramParsed.success) {
      res.status(400).json({ message: "Valid receiver ID is required" });
      return;
    }

    const bodyParsed = sendMessageBodySchema.safeParse(req.body ?? {});
    if (!bodyParsed.success) {
      res.status(400).json({
        message: bodyParsed.error.issues[0]?.message ?? "Invalid message payload",
      });
      return;
    }

    const { text, image, clientMessageId, attachments } = bodyParsed.data;
    const attachment = req.file;
    const senderId = req.user!.id;
    const receiverId = paramParsed.data.id;

    let imageURL: string | undefined;
    const attachmentInputs: MessageAttachmentInput[] = attachments ? [...attachments] : [];

    if (image) {
      const uploadImage = await cloudinary.uploader.upload(image);
      imageURL = uploadImage.secure_url;
    }

    if (attachment) {
      const dataUri = `data:${attachment.mimetype};base64,${attachment.buffer.toString("base64")}`;
      const uploadResult = await cloudinary.uploader.upload(dataUri, {
        resource_type: "auto",
        folder: "chat-app/messages",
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
          mimeType: attachment.mimetype,
        },
      });
    }

    if (imageURL) {
      attachmentInputs.push({
        type: "IMAGE",
        url: imageURL,
        provider: "cloudinary",
      });
    }

    const clientMessage = await createDirectMessage({
      senderId,
      receiverId,
      text,
      clientMessageId,
      attachments: attachmentInputs,
    });
    emitToUser(receiverId, "message:new", clientMessage);

    res.status(201).json(clientMessage);
  } catch (err) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ message: err.message });
      return;
    }

    console.error("Error sending messages ", err);
    res.status(500).json({
      message: "Error sending messages",
    });
  }
};
