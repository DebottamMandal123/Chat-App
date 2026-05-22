import { Request } from "express";

export interface CustomRequest extends Request {
    user?: {
        id: string;
        email: string;
        phoneNumber?: string | null;
        fullName: string;
        profilePic: string | null;
        createdAt: Date;
        updatedAt: Date;
    };
}
