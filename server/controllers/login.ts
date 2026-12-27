import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import generateJWTandSetCookie from "../utils/generateJWT&SetCookie";
import { prisma } from "../db/prisma";
import { toClientUser } from "../utils/apiMappers";
import { loginSchema } from "../utils/validation";

export const login = async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message ?? "All fields are required",
      });
      return;
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordCorrect) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    generateJWTandSetCookie(user.id, res);
    res.status(200).json(toClientUser(user));
  } catch (err) {
    console.error("Error in log in controller ", err);
    res.status(500).json({
      message: "Error in log in controller",
    });
  }
};
