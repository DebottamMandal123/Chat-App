import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { AppError } from "../utils/errors";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    res.status(statusCode).json({ message: err.message });
    return;
  }

  if (
    typeof err === "object" &&
    err !== null &&
    "type" in err &&
    (err as { type?: unknown }).type === "entity.too.large"
  ) {
    res.status(413).json({ message: "Request payload too large" });
    return;
  }

  if (
    err instanceof SyntaxError &&
    typeof err === "object" &&
    "status" in err &&
    (err as { status?: unknown }).status === 400
  ) {
    res.status(400).json({ message: "Invalid JSON payload" });
    return;
  }

  console.error("Unhandled server error:", err);
  res.status(500).json({ message: "Internal server error" });
};
