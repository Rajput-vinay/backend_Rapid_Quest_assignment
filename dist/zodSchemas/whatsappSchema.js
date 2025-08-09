"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhookEnvelopeSchema = exports.WaChangeValueSchema = exports.WaStatusSchema = exports.WaMessageSchema = void 0;
const zod_1 = require("zod");
exports.WaMessageSchema = zod_1.z.object({
    id: zod_1.z.string(),
    from: zod_1.z.string(),
    timestamp: zod_1.z.string(),
    type: zod_1.z.string(),
    text: zod_1.z.object({ body: zod_1.z.string() }).optional(),
});
exports.WaStatusSchema = zod_1.z.object({
    id: zod_1.z.string(),
    meta_msg_id: zod_1.z.string().optional(),
    recipient_id: zod_1.z.string().optional(),
    status: zod_1.z.enum(["sent", "delivered", "read", "failed"]).or(zod_1.z.string()),
    timestamp: zod_1.z.string(),
});
exports.WaChangeValueSchema = zod_1.z.object({
    messaging_product: zod_1.z.string().optional(),
    metadata: zod_1.z
        .object({
        display_phone_number: zod_1.z.string().optional(),
        phone_number_id: zod_1.z.string().optional(),
    })
        .optional(),
    contacts: zod_1.z
        .array(zod_1.z.object({
        profile: zod_1.z.object({ name: zod_1.z.string().optional() }).optional(),
        wa_id: zod_1.z.string(),
    }))
        .optional(),
    messages: zod_1.z.array(exports.WaMessageSchema).optional(),
    statuses: zod_1.z.array(exports.WaStatusSchema).optional(),
});
exports.WebhookEnvelopeSchema = zod_1.z.object({
    payload_type: zod_1.z.string().optional(),
    _id: zod_1.z.string().optional(),
    metaData: zod_1.z.object({
        entry: zod_1.z.array(zod_1.z.object({
            id: zod_1.z.string().optional(),
            changes: zod_1.z.array(zod_1.z.object({
                field: zod_1.z.string(),
                value: exports.WaChangeValueSchema,
            })),
        })),
        object: zod_1.z.string().optional(),
    }),
});
