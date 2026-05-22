import { Request, Response } from "express"
import bcrypt from "bcryptjs"
import generateJWTandSetCookie from "../utils/generateJWT&SetCookie";
import { prisma } from "../db/prisma";
import { toClientUser } from "../utils/apiMappers";

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            })
        }

        const user = await prisma.user.findUnique({
            where: {
                email
            }
        })

        if (!user) {
            return res.status(400).json({
                message: "User with this email does not exist, please sign up to create an account"
            })
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.passwordHash);

        if (!isPasswordCorrect) {
            return res.status(400).json({
                message: "Incorrect password"
            })
        }

        generateJWTandSetCookie(user.id, res);

        res.status(200).json(toClientUser(user))

    }
    catch(err) {
        console.error("Error in log in controller ", err);
        res.status(500).json({
            message: "Error in log in controller"
        })
    }
}
