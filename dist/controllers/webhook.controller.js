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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostWebhook = void 0;
const http_1 = require("../utils/http");
const whatsappSchema_1 = require("../zodSchemas/whatsappSchema");
const messages_service_1 = require("../service/messages.service");
/**
 * Handler to receive and process incoming WhatsApp webhook events.
 *
 * 1. Validates the incoming request body against the WebhookEnvelopeSchema using Zod.
 * 2. Iterates over each entry and changes inside the webhook payload.
 * 3. For each message in the changes, it (creates/updates) the message in DB.
 * 4. For each status update, it applies the status update in DB.
 * 5. Returns a success JSON response after processing all entries.
 *
 */
const PostWebhook = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    // Validate and parse the request body using Zod schema
    const parsed = whatsappSchema_1.WebhookEnvelopeSchema.parse(req.body);
    const entries = parsed.metaData.entry || [];
    for (const entry of entries) {
        for (const change of entry.changes) {
            const cv = change.value;
            // Process incoming messages array (if present)
            if (cv.messages) {
                for (const msg of cv.messages) {
                    // Upsert inbound or outbound message into DB
                    yield (0, messages_service_1.upsertInboundOrOutboundMessage)({ changeValue: cv, msg });
                }
            }
            if (cv.statuses) {
                for (const st of cv.statuses) {
                    // Apply status update to message in DB
                    yield (0, messages_service_1.applyStatusUpdate)(cv, st);
                }
            }
        }
    }
    // Respond with success confirmation
    return res.json((0, http_1.ok)({ received: true }));
});
exports.PostWebhook = PostWebhook;
