import express from "express"
import http from "http"
import cors from "cors"
import cookieParser from "cookie-parser"
import { env } from "./config/env"
import { initSocketServer } from "./socket/socket"

import authRoutes from "./routes/auth.route"
import messageRoutes from "./routes/message.route"
import userRoutes from "./routes/user.route"

const app = express();
const httpServer = http.createServer(app);
initSocketServer(httpServer);

app.use(cors({
    origin: env.clientOrigin, 
    credentials: true,               
}));

app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/message", messageRoutes);
app.use("/api/user", userRoutes);

httpServer.listen(env.port, () => {
    console.log(`You are listening on port ${env.port}`) 
})
