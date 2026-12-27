type DbUser = {
  id: string;
  email: string;
  phoneNumber?: string | null;
  fullName: string;
  profilePic: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type DbAttachment = {
  id: string;
  type: string;
  url: string;
  provider: string;
  providerAssetId: string | null;
  format?: string | null;
  resourceType?: string | null;
  originalName?: string | null;
  width: number | null;
  height: number | null;
  sizeBytes: number | null;
  metadata?: unknown;
  createdAt: Date;
};

type DbMessage = {
  id: string;
  clientMessageId?: string | null;
  senderId: string;
  text: string | null;
  createdAt: Date;
  updatedAt: Date;
  conversation: {
    members: Array<{ userId: string }>;
  };
  attachments?: DbAttachment[];
};

export const toClientUser = (user: DbUser) => ({
  _id: user.id,
  email: user.email,
  phoneNumber: user.phoneNumber ?? "",
  fullName: user.fullName,
  profilePic: user.profilePic ?? "",
  createdAt: user.createdAt.toISOString(),
  updatedAt: user.updatedAt.toISOString(),
});

export const toDirectoryUser = (user: Omit<DbUser, "phoneNumber">) => ({
  _id: user.id,
  email: user.email,
  phoneNumber: "",
  fullName: user.fullName,
  profilePic: user.profilePic ?? "",
  createdAt: user.createdAt.toISOString(),
  updatedAt: user.updatedAt.toISOString(),
});

export const toClientMessage = (message: DbMessage, currentUserId?: string) => {
  const receiverId =
    message.conversation.members.find((member) => member.userId !== message.senderId)
      ?.userId ??
    message.conversation.members.find((member) => member.userId !== currentUserId)
      ?.userId ??
    "";

  const imageAttachment = message.attachments?.find((attachment) => attachment.type === "IMAGE");

  return {
    _id: message.id,
    senderId: message.senderId,
    clientMessageId: message.clientMessageId ?? null,
    receiverId,
    text: message.text ?? "",
    image: imageAttachment?.url,
    attachments:
      message.attachments?.map((attachment) => ({
        _id: attachment.id,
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
        createdAt: attachment.createdAt.toISOString(),
      })) ?? [],
    createdAt: message.createdAt.toISOString(),
    updatedAt: message.updatedAt.toISOString(),
  };
};
