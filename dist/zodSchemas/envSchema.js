"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const zod_1 = require("zod");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const EnvSchema = zod_1.z.object({
    PORT: zod_1.z.string().default("3001"),
    MONGODB_URI: zod_1.z.string().url(),
    CORS_ORIGIN: zod_1.z.string().default("*"),
    ENABLE_SOCKET: zod_1.z.string().default("false")
});
const env = EnvSchema.parse(process.env);
exports.default = {
    port: parseInt(env.PORT, 10),
    mongoUrl: env.MONGODB_URI,
    corsOrigin: env.CORS_ORIGIN,
    enableSocket: env.ENABLE_SOCKET
};
