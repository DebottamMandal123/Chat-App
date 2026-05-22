import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const demoUsers = [
  {
    email: "mira@example.com",
    phoneNumber: "+919876543210",
    fullName: "Mira Kapoor",
    profilePic: "https://api.dicebear.com/9.x/initials/svg?seed=Mira%20Kapoor",
  },
  {
    email: "aarav@example.com",
    phoneNumber: "+919876543211",
    fullName: "Aarav Mehta",
    profilePic: "https://api.dicebear.com/9.x/initials/svg?seed=Aarav%20Mehta",
  },
  {
    email: "nisha@example.com",
    phoneNumber: "+919876543212",
    fullName: "Nisha Rao",
    profilePic: "https://api.dicebear.com/9.x/initials/svg?seed=Nisha%20Rao",
  },
];

const main = async () => {
  const passwordHash = await bcrypt.hash("password123", 10);

  for (const user of demoUsers) {
    await (prisma.user as any).upsert({
      where: {
        email: user.email,
      },
      update: {
        fullName: user.fullName,
        phoneNumber: user.phoneNumber,
        profilePic: user.profilePic,
      },
      create: {
        ...user,
        passwordHash,
      },
    });
  }

  console.log("Seeded demo users. Password for each demo user: password123");
};

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
