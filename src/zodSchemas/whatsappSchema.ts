import { time, timeStamp } from "console";
import { z } from "zod";

export const WaMessageSchema = z.object({
  id: z.string(),
  from: z.string(),
  timestamp: z.string(),
  type: z.string(),
  text: z.object({ body: z.string() }).optional(),
});

export const WaStatusSchema = z.object({
  id: z.string(),
  meta_msg_id: z.string().optional(),
  recipient_id: z.string().optional(),
  status: z.enum(["sent", "delivered", "read", "failed"]).or(z.string()),
  timestamp: z.string(),
});

export const WaChangeValueSchema = z.object({
  messaging_product: z.string().optional(),
  metadata: z
    .object({
      display_phone_number: z.string().optional(),
      phone_number_id: z.string().optional(),
    })
    .optional(),
  contacts: z
    .array(
      z.object({
        profile: z.object({ name: z.string().optional() }).optional(),
        wa_id: z.string(),
      })
    )
    .optional(),

  messages: z.array(WaMessageSchema).optional(),
  statuses: z.array(WaStatusSchema).optional(),
});

export const WebhookEnvelopeSchema = z.object({
  payload_type: z.string().optional(),
  _id: z.string().optional(),
  metaData: z.object({
    entry: z.array(
      z.object({
        id: z.string().optional(),
        changes: z.array(
          z.object({
            field: z.string(),
            value: WaChangeValueSchema,
          })
        ),
      })
    ),
    object: z.string().optional(),
  }),
});

export type WebhookEnvelope = z.infer<typeof WebhookEnvelopeSchema>;
export type WaChangeValue = z.infer<typeof WaChangeValueSchema>;
export type WaMessage = z.infer<typeof WaChangeValueSchema>;
export type WaStatus = z.infer<typeof WaStatusSchema>;
