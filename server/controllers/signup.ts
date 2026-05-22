import { Request, Response } from 'express';
import bcrypt from "bcryptjs"
import generateJWTandSetCookie from '../utils/generateJWT&SetCookie';
import { prisma } from '../db/prisma';
import { toClientUser } from '../utils/apiMappers';
import { normalizePhoneNumber } from '../utils/phone';

export const signup = async (req: Request, res: Response) => {
    try {
        const { email, fullName, phoneNumber, password, confirmPassword } = req.body 

        if (!email || !fullName || !password || !confirmPassword) {
            return res.status(400).json({
                message: "All fileds are required"
            })
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            })
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                message: "Passwords do not match, please try again"
            })
        }

        const user = await prisma.user.findUnique({
            where: {
                email
            }
        })

        if (user) {
            return res.status(400).json({
                message: "Email already exists"
            })
        } 

        const normalizedPhoneNumber = phoneNumber ? normalizePhoneNumber(phoneNumber) : undefined;

        if (normalizedPhoneNumber) {
            const existingPhoneUser = await (prisma.user as any).findUnique({
                where: {
                    phoneNumber: normalizedPhoneNumber
                }
            })

            if (existingPhoneUser) {
                return res.status(400).json({
                    message: "Phone number already exists"
                })
            }
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt)

        const newUser = await prisma.user.create({
            data: {
            email,
            phoneNumber: normalizedPhoneNumber,
            fullName,
            passwordHash: hashedPassword
            } as any
        })

        if (newUser) {
            generateJWTandSetCookie(newUser.id, res)

            res.status(200).json(toClientUser(newUser))
        }
        else {
            return res.status(400).json({
                message: "Invalid user data"
            })
        }
    }
    catch(err) {
        console.error("Error in sign up controller ", err)
        res.status(500).json({
            message: "Error in sign up controller"
        })
    }
}
