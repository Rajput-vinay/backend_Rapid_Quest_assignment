import { Router } from "express";
import { validate } from "../middleware/validate";
import { GetChats,GetChatMessage,GetChatMessagesSchema,PostMessage,PostMessageSchema } from "../controllers/messages.controller";


const router = Router()

router.get("/chats",GetChats)
router.get("/chats/:wa_id/messages",validate(GetChatMessagesSchema),GetChatMessage);
router.post("/chats/:wa_id/messages",validate(PostMessageSchema),PostMessage);

export default router