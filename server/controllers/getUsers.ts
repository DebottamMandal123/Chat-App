import { Response } from "express"
import { CustomRequest } from "../types/CustomReqest"
import { prisma } from "../db/prisma";
import { toClientUser } from "../utils/apiMappers";
import { normalizePhoneNumbers } from "../utils/phone";

export const getUsers = async (req: CustomRequest, res: Response) => {
    try {
        const loggedInUserId = req.user!.id;
        const users = await (prisma.user as any).findMany({
            where: {
                id: {
                    not: loggedInUserId
                }
            },
            orderBy: {
                fullName: "asc"
            }
        });

        res.status(200).json(users.map(toClientUser));
    }
    catch(err) {
        console.error("Error fetching the user for the sidebar ", err);
        res.status(500).json({
            message: "Error fethcing the users for the sidebar"
        })
    }
}

export const findUsersByPhoneNumbers = async (req: CustomRequest, res: Response) => {
    try {
        const loggedInUserId = req.user!.id;
        const phoneNumbers = normalizePhoneNumbers(Array.isArray(req.body.phoneNumbers) ? req.body.phoneNumbers : []);

        if (phoneNumbers.length === 0) {
            res.status(400).json({
                message: "Provide at least one phone number"
            })
            return;
        }

        const users = await (prisma.user as any).findMany({
            where: {
                id: {
                    not: loggedInUserId
                },
                phoneNumber: {
                    in: phoneNumbers
                }
            },
            orderBy: {
                fullName: "asc"
            }
        });

        res.status(200).json(users.map(toClientUser));
    }
    catch(err) {
        console.error("Error finding users by phone numbers ", err);
        res.status(500).json({
            message: "Error finding users by phone numbers"
        })
    }
}
