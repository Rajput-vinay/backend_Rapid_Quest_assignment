
import {z} from "zod"
import dotenv from "dotenv"
dotenv.config()


const EnvSchema = z.object({
    PORT:z.string().default("3001"),
    MONGODB_URI:z.string().url(),
    CORS_ORIGIN:z.string().default("*"),
    ENABLE_SOCKET: z.string().default("false")
})

const env = EnvSchema.parse(process.env)



export default {
    port: parseInt(env.PORT, 10),
    mongoUrl:env.MONGODB_URI,
    corsOrigin: env.CORS_ORIGIN,
    enableSocket:env.ENABLE_SOCKET
}