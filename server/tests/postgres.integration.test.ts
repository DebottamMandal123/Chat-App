import { randomUUID } from "crypto";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../db/prisma";
import { findOrCreateDirectConversation } from "../services/conversation.service";
import { createDirectMessage } from "../services/message.service";

const runDbTests = process.env.RUN_DB_TESTS === "true";

describe.skipIf(!runDbTests)("PostgreSQL integration invariants", () => {
  const createdUserIds: string[] = [];

  const createTestUser = async (label: string) => {
    const suffix = randomUUID().slice(0, 8);
    const user = await prisma.user.create({
      data: {
        email: `${label}-${suffix}@example.test`,
        fullName: `Test ${label}`,
        passwordHash: "hashed-password",
      },
    });
    createdUserIds.push(user.id);
    return user;
  };

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("handles concurrent direct conversation creation without throwing P2002", async () => {
    const alice = await createTestUser("alice");
    const bob = await createTestUser("bob");

    const [convoA, convoB] = await Promise.all([
      findOrCreateDirectConversation(alice.id, bob.id),
      findOrCreateDirectConversation(bob.id, alice.id),
    ]);

    expect(convoA.id).toBe(convoB.id);
    expect(convoA.directKey).toBe(convoB.directKey);
  });

  it("keeps clientMessageId idempotent for the sender and rejects collisions from other users", async () => {
    const sender = await createTestUser("sender");
    const receiver = await createTestUser("receiver");
    const intruder = await createTestUser("intruder");
    const clientMessageId = `msg-${randomUUID()}`;

    const [first, retry] = await Promise.all([
      createDirectMessage({
        senderId: sender.id,
        receiverId: receiver.id,
        text: "hello once",
        clientMessageId,
      }),
      createDirectMessage({
        senderId: sender.id,
        receiverId: receiver.id,
        text: "hello once",
        clientMessageId,
      }),
    ]);

    expect(first._id).toBe(retry._id);

    await expect(
      createDirectMessage({
        senderId: intruder.id,
        receiverId: receiver.id,
        text: "collision probe",
        clientMessageId,
      }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });
});
