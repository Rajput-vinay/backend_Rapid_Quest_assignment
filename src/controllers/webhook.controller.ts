import { Request, Response } from "express";
import { ok } from "../utils/http";
import { WebhookEnvelopeSchema } from "../zodSchemas/whatsappSchema";
import { applyStatusUpdate, upsertInboundOrOutboundMessage } from "../service/messages.service";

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
export const PostWebhook = async (req: Request, res: Response) => {
  // Validate and parse the request body using Zod schema
  const parsed = WebhookEnvelopeSchema.parse(req.body);
  const entries = parsed.metaData.entry || [];

  for (const entry of entries) {
    for (const change of entry.changes) {
      const cv = change.value;

      // Process incoming messages array (if present)
      if (cv.messages) {
        for (const msg of cv.messages) {
          // Upsert inbound or outbound message into DB
          await upsertInboundOrOutboundMessage({ changeValue: cv, msg });
        }
      }

      
      if (cv.statuses) {
        for (const st of cv.statuses) {
          // Apply status update to message in DB
          await applyStatusUpdate(cv, st);
        }
      }
    }
  }

  // Respond with success confirmation
  return res.json(ok({ received: true }));
};
