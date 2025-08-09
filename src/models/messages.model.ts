import mongoose, { Schema, InferSchemaType } from "mongoose";

export type Direction = "in" | "out";
export type Status =
  | "initiated"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "ok";

const ContentSchema = new Schema(
  {
    type: { type: String, required: true },
    text: { type: String, default: null },
    media: {
      url: String,
      mime_type: String,
      caption: String,
    },
    raw: { type: Schema.Types.Mixed, required: true },
  },
  { _id: false }
);

const TimestampsSchema = new Schema(
  {
    created_at: { type: Date, required: true },
    updated_at: { type: Date, required: true },
    message_at: { type: Date },
    sent_at: { type: Date },
    delivered_at: { type: Date },
    read_at: { type: Date },
  },
  { _id: false }
);

const MessageSchema = new Schema(
  {
    wa_id: { type: String, required: true, index: true },
    direction: { type: String, enum: ["in", "out"], required: true },
    message_id: { type: String, required: true, unique: true, index: true },
    meta_msg_id: { type: String, default: null },
    business_phone_id: { type: String, default: null },
    name: { type: String, default: null },
    content: { type: ContentSchema, required: true },
    status: {
      type: String,
      enum: ["initiated", "sent", "delivered", "read", "failed", "ok"],
      required: true,
    },
    messaging_product: { type: String, default: "whatsapp" },
    timestamps: { type: TimestampsSchema, required: true },
    chat_key: { type: String, required: true, index: true },
  },
  {
    collection: "processed_messages",
  }
);

// Compound index for sorting within a chat
MessageSchema.index({ wa_id: 1, "timestamps.message_at": 1 });
MessageSchema.index({ "timestamps.updated_at": -1 });

export type MessageDoc = InferSchemaType<typeof MessageSchema>;
export const MessageModel = mongoose.model("Message", MessageSchema);

export type ChatListItem = {
  wa_id: string;
  name?: string | null;
  last_message?: {
    text?: string | null;
    status?: Status;
    direction: Direction;
    at?: Date;
  };
  last_message_at?: Date | null;
  unread?: number;
};
