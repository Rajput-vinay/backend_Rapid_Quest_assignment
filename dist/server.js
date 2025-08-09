"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const envSchema_1 = __importDefault(require("./zodSchemas/envSchema"));
const app_1 = __importDefault(require("./app"));
const db_1 = require("./db");
const logger_1 = __importDefault(require("./utils/logger"));
function main() {
    return __awaiter(this, void 0, void 0, function* () {
        yield (0, db_1.connectDB)();
        const server = http_1.default.createServer(app_1.default);
        // 3. If WebSocket/Socket.IO is enabled in env settings
        if (envSchema_1.default.enableSocket) {
            // Create a Socket.IO server and attach it to the HTTP server
            const io = new socket_io_1.Server(server, {
                cors: { origin: envSchema_1.default.corsOrigin }
            });
            global.io = io;
            // Handle client connections
            io.on("connection", (socket) => {
                // Client can join a specific "room" for targeted events
                socket.on("join", (room) => socket.join(room));
            });
        }
        server.listen(envSchema_1.default.port, () => {
            logger_1.default.info(`API listening on: ${envSchema_1.default.port}`);
        });
    });
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
