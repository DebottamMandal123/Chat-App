import { Response } from "express";
import { CustomRequest } from "../types/CustomReqest";
import { prisma } from "../db/prisma";
import { toDirectoryUser } from "../utils/apiMappers";
import { normalizePhoneNumbers } from "../utils/phone";
import { contactLookupSchema } from "../utils/validation";

const directoryUserSelect = {
  id: true,
  email: true,
  fullName: true,
  profilePic: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const getUsers = async (req: CustomRequest, res: Response) => {
  try {
    const loggedInUserId = req.user!.id;
    const users = await prisma.user.findMany({
      where: {
        id: {
          not: loggedInUserId,
        },
      },
      select: directoryUserSelect,
      orderBy: {
        fullName: "asc",
      },
    });

    res.status(200).json(users.map(toDirectoryUser));
  } catch (err) {
    console.error("Error fetching the user for the sidebar ", err);
    res.status(500).json({
      message: "Error fetching the users for the sidebar",
    });
  }
};

export const findUsersByPhoneNumbers = async (req: CustomRequest, res: Response) => {
  try {
    const loggedInUserId = req.user!.id;
    const parsed = contactLookupSchema.safeParse(req.body ?? {});

    if (!parsed.success) {
      res.status(400).json({
        message: "Provide at least one phone number",
      });
      return;
    }

    const phoneNumbers = normalizePhoneNumbers(parsed.data.phoneNumbers);

    if (phoneNumbers.length === 0) {
      res.status(400).json({
        message: "Provide at least one phone number",
      });
      return;
    }

    const users = await prisma.user.findMany({
      where: {
        id: {
          not: loggedInUserId,
        },
        phoneNumber: {
          in: phoneNumbers,
        },
      },
      select: directoryUserSelect,
      orderBy: {
        fullName: "asc",
      },
    });

    res.status(200).json(users.map(toDirectoryUser));
  } catch (err) {
    console.error("Error finding users by phone numbers ", err);
    res.status(500).json({
      message: "Error finding users by phone numbers",
    });
  }
};
