import multer from "multer";

export const uploadMessageAttachment = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
}).single("attachment");
