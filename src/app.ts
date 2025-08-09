import express from 'express'
import cors from "cors"
import morgan from 'morgan'
import env from "./zodSchemas/envSchema"
import messagesRoutes from "./routes/messages.routes"
import webhookRoutes from "./routes/webhook.routes"
import { errorHandler } from './middleware/error'
import contactsRoutes from "./routes/contacts.routes"
const app = express();
app.use(express.json({limit:"1mb"}));
app.use(cors({origin:env.corsOrigin}));
app.use(morgan("dev"));

// Health
app.get("/api/health",(_req,res)=>res.json({ok:true}))


// Routes

app.use("/api",messagesRoutes)
app.use("/api",webhookRoutes)
app.use("/api", contactsRoutes);
// Error handler

app.use(errorHandler);

export default app