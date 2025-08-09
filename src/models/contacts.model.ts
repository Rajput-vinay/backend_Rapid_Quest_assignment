
import mongoose, { Schema, InferSchemaType } from "mongoose";

const ContactSchema = new Schema({
  wa_id: { type: String, required: true, unique: true, index: true },
  name: { type: String, default: null },
  avatarUrl: { type: String, default: null },
  created_at: { type: Date, default: () => new Date() }
}, { collection: "contacts" });

export type ContactDoc = InferSchemaType<typeof ContactSchema>;
export const ContactModel = mongoose.model("Contact", ContactSchema);
