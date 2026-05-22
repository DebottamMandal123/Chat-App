import { prisma } from "../db/prisma";

const getDirectKey = (userAId: string, userBId: string) => [userAId, userBId].sort().join(":");

export const findDirectConversation = async (userAId: string, userBId: string) => {
  const directKey = getDirectKey(userAId, userBId);

  return prisma.conversation.findUnique({
    where: {
      directKey,
    },
    include: {
      members: true,
    },
  });
};

export const findOrCreateDirectConversation = async (userAId: string, userBId: string) => {
  const existingConversation = await findDirectConversation(userAId, userBId);

  if (existingConversation) {
    return existingConversation;
  }

  return prisma.conversation.create({
    data: {
      directKey: getDirectKey(userAId, userBId),
      members: {
        create: [{ userId: userAId }, { userId: userBId }],
      },
    },
    include: {
      members: true,
    },
  });
};
