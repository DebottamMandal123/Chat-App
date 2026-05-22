import express, { Router } from "express"
import { protectRoute } from "../middleware/auth.middleware";
import { getMessages } from "../controllers/getMessages";
import { sendMessages } from "../controllers/sendMessages";
import { uploadMessageAttachment } from "../middleware/upload.middleware";
import { createUploadSignature } from "../controllers/uploadSignature";

const router: Router = express.Router();

router.get("/:id", protectRoute, getMessages as express.RequestHandler)
router.post("/upload-signature", protectRoute, createUploadSignature as express.RequestHandler)
router.post("/send/:id", protectRoute, uploadMessageAttachment, sendMessages as express.RequestHandler)

export default router
