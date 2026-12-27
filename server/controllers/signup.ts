import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import generateJWTandSetCookie from "../utils/generateJWT&SetCookie";
import { prisma } from "../db/prisma";
import { toClientUser } from "../utils/apiMappers";
import { normalizePhoneNumber } from "../utils/phone";
import { signupSchema } from "../utils/validation";
import { isPrismaUniqueViolation } from "../utils/errors";

export const signup = async (req: Request, res: Response) => {
  try {
    const parsed = signupSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message ?? "Invalid signup payload",
      });
      return;
    }

    const { email, fullName, phoneNumber, password } = parsed.data;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      res.status(409).json({
        message: "Email already exists",
      });
      return;
    }

    const normalizedPhoneNumber = phoneNumber ? normalizePhoneNumber(phoneNumber) : undefined;

    if (normalizedPhoneNumber) {
      const existingPhoneUser = await prisma.user.findUnique({
        where: { phoneNumber: normalizedPhoneNumber },
      });

      if (existingPhoneUser) {
        res.status(409).json({
          message: "Phone number already exists",
        });
        return;
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await prisma.user.create({
      data: {
        email,
        phoneNumber: normalizedPhoneNumber || null,
        fullName,
        passwordHash: hashedPassword,
      },
    });

    generateJWTandSetCookie(newUser.id, res);
    res.status(201).json(toClientUser(newUser));
  } catch (err) {
    if (isPrismaUniqueViolation(err)) {
      res.status(409).json({
        message: "Email or phone number already exists",
      });
      return;
    }

    console.error("Error in sign up controller ", err);
    res.status(500).json({
      message: "Error in sign up controller",
    });
  }
};
