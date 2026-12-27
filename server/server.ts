import http from "http";
import { assertRequiredEnv, env } from "./config/env";
import { createApp } from "./app";
import { initSocketServer } from "./socket/socket";
import { prisma } from "./db/prisma";

assertRequiredEnv();

const app = createApp();
const httpServer = http.createServer(app);
const io = initSocketServer(httpServer);

httpServer.listen(env.port, () => {
  console.log(`You are listening on port ${env.port}`);
});

let isShuttingDown = false;

const shutdown = (signal: string) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`Received ${signal}, shutting down gracefully...`);

  const forceTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out, forcing exit");
    process.exit(1);
  }, 10000);
  forceTimer.unref();

  io.close(() => {
    httpServer.close(async () => {
      await prisma.$disconnect();
      clearTimeout(forceTimer);
      process.exit(0);
    });
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
