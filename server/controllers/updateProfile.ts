import { Request, Response } from "express"
import cloudinary from "../utils/cloudinary";
import multer from "multer";
import { CustomRequest } from "../types/CustomReqest";
import { prisma } from "../db/prisma";
import { toClientUser } from "../utils/apiMappers";

const storage = multer.memoryStorage();
const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(null, false);
        }
    }
});

export const uploadMiddleware = upload.single('profilePic');

export const updateProfile = async (req: CustomRequest, res: Response) => {
    try {
        const userId = req.user!.id

        if (!req.file) {
            return res.status(401).json({
                message: "Profile pic not found"
            })
        }

        const profilePic = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
        const uploadedProfilePic = await cloudinary.uploader.upload(profilePic)
        const updateUser = await prisma.user.update({
            where: {
                id: userId
            },
            data: {
                profilePic: uploadedProfilePic.secure_url
            }
        })

        res.status(200).json({
            updatedUser: toClientUser(updateUser)
        })
    }
    catch(err) {
        console.error("Error in update profile controller ", err);
        res.status(500).json({
            message: "Error updating profile pic"
        })
    }
}
