import { Router } from "express";
import { PostWebhook } from "../controllers/webhook.controller";

const router = Router()

router.post("/webhook",PostWebhook)
export default router;