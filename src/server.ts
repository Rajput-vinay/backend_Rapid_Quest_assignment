import http from 'http'; 
import { Server as SocketIOServer } from "socket.io"; 
import env from "./zodSchemas/envSchema"; 
import app from './app';
import { connectDB } from './db'; 
import logger from './utils/logger'; 


async function main() {
    
    await connectDB();

    const server = http.createServer(app);

    // 3. If WebSocket/Socket.IO is enabled in env settings
    if (env.enableSocket) {
        // Create a Socket.IO server and attach it to the HTTP server
        const io = new SocketIOServer(server, {
            cors: { origin: env.corsOrigin } 
        });

         
             global.io = io;
        // Handle client connections
        io.on("connection", (socket) => {
            // Client can join a specific "room" for targeted events
            socket.on("join", (room: string) => socket.join(room));
        });

    }
    server.listen(env.port, () => {
        logger.info(`API listening on: ${env.port}`);
    });
}


main().catch((err) => {
    console.error(err);
    process.exit(1);
});
