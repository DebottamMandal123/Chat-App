import http from "http";
import { assertRequiredEnv, env } from "./config/env";
import { createApp } from "./app";
import { initSocketServer } from "./socket/socket";

assertRequiredEnv();

const app = createApp();
const httpServer = http.createServer(app);
initSocketServer(httpServer);

httpServer.listen(env.port, () => {
  console.log(`You are listening on port ${env.port}`);
});
