import { v4 as uuidv4 } from "uuid";
import { MessageModel, MessageDoc, Status } from "../models/messages.model.js";
import { PipelineStage } from "mongoose";
import logger from "../utils/logger.js";

/**
 * Converts a string representing seconds since epoch to a JavaScript Date object.
 * Returns undefined if input is missing or invalid.
 * @param secStr - string representing seconds since UNIX epoch
 */
export function toDateSec(secStr?: string) {
  if (!secStr) return undefined;
  const n = Number(secStr);
  if (Number.isNaN(n)) return undefined;
  return new Date(n * 1000); // convert seconds to milliseconds
}

/**
 * Emits a socket event notifying clients a message was created.
 * Sends the message document to the room named after the WhatsApp ID.
 
 */
function emitCreated(doc: MessageDoc) {
  global.io?.to(`wa:${doc.wa_id}`).emit("message:created", doc);
}

/**
 * Emits a socket event notifying clients a message was updated.
 * Sends the message ID and the updated fields.
 
 */
function emitUpdated(doc: MessageDoc) {
  global.io?.to(`wa:${doc.wa_id}`).emit("message:updated", {
    message_id: doc.message_id,
    patch: { status: doc.status, timestamps: doc.timestamps }
  });
}

/**
 * Upserts (inserts or updates) an inbound or outbound message into the database.
 * If the message already exists (based on message_id), it is not duplicated.
 * Emits creation event if newly inserted.
 * 
 * @param opts - contains changeValue (metadata and contacts info) and msg (raw message)
 * @returns the message document inserted or found
 */
export async function upsertInboundOrOutboundMessage(opts: {
  changeValue: any;
  msg: any;
}): Promise<MessageDoc> {
  const cv = opts.changeValue;
  const msg = opts.msg;

  // Extract business phone info from metadata if available
  const business_phone_id: string | null = cv?.metadata?.phone_number_id ?? null;
  const display_phone: string | null = cv?.metadata?.display_phone_number ?? null;

  // Extract contact array from changeValue contacts
  const contact = Array.isArray(cv?.contacts) ? cv.contacts : undefined;
  // Extract contact name if present
console.log("contact",contact)
  const name: string | null = contact?.[0]?.profile?.name ?? null;
  console.log("name",name)

  // Identify if message is outbound by comparing 'from' field to display phone number
  const from: string = msg.from;
  const isOutbound = display_phone && from === display_phone;

  // Determine WhatsApp ID: either from contact or from fields based on outbound/inbound
  const wa_id: string =
    contact?.wa_id || (isOutbound ? (cv?.statuses?.[0]?.recipient_id ?? "") : from);

    const messaging_product = cv?.messaging_product ?? "whatsapp";
  const now = new Date();

  // Compose the message document for MongoDB
  const doc: MessageDoc = {
    wa_id,
    direction: isOutbound ? "out" : "in",
    message_id: msg.id,
    meta_msg_id: msg.meta_msg_id ?? null,
    business_phone_id: business_phone_id ?? "",
    name:name ?? "",
    content: {
      type: msg.type,
      text: msg.text?.body ?? null,
      media: null, // can be enhanced to include media info
      raw: msg
    },
    status: isOutbound ? "sent" : "ok",
    messaging_product: messaging_product ?? "whatsapp",
    timestamps: {
      created_at: now,
      updated_at: now,
      message_at: toDateSec(msg.timestamp) ?? now
    },
    chat_key: wa_id
  };

  // Upsert message by message_id; $setOnInsert avoids duplicates on insert
  const res = await MessageModel.findOneAndUpdate(
    { message_id: doc.message_id },
    { $setOnInsert: doc },
    { new: true, upsert: true }
  ).lean<MessageDoc>();

  // Check if it was newly inserted by comparing timestamps (naive check)
  const existing = await MessageModel.findOne({ message_id: doc.message_id }).lean<MessageDoc>();
  if (existing && existing.timestamps.created_at.getTime() === now.getTime()) {
    // New insert detected; emit created event
    emitCreated(existing);
    return existing;
  }
  // Otherwise return existing document
  return existing!;
}

/**
 * Applies a status update (sent, delivered, read, failed) to a message by message_id.
 * If message does not exist, creates a placeholder message with the status.
 * Emits update event after changes.
 * 
 * @param cv - changeValue metadata, contacts etc.
 * @param st - status update object containing status, timestamp, etc.
 * @returns the updated or created message document
 */
export async function applyStatusUpdate(cv: any, st: any) {
  // Map raw status string to defined Status enum
  const statusMap: Record<string, Status> = {
    sent: "sent",
    delivered: "delivered",
    read: "read",
    failed: "failed"
  };
  const status: Status = statusMap[st.status] ?? "sent";

  // Prepare fields to update in DB
  const setFields: any = {
    status,
    "timestamps.updated_at": new Date()
  };

  // Convert timestamp string to Date
  const when = toDateSec(st.timestamp);
  // Set specific timestamp fields based on status type
  if (status === "sent") setFields["timestamps.sent_at"] = when ?? new Date();
  if (status === "delivered") setFields["timestamps.delivered_at"] = when ?? new Date();
  if (status === "read") setFields["timestamps.read_at"] = when ?? new Date();

  // Try updating existing message by message_id
  let doc = await MessageModel.findOneAndUpdate(
    { message_id: st.id },
    { $set: setFields },
    { new: true }
  ).lean<MessageDoc>();

  // If no document found, create a placeholder message
  if (!doc) {
    const contact = Array.isArray(cv?.contacts) ? cv.contacts : undefined;
    const wa_id: string = st.recipient_id ?? contact?.wa_id ?? "unknown";
    const now = new Date();

    const placeholder: MessageDoc = {
      wa_id,
      direction: "out",
      message_id: st.id,
      meta_msg_id: st.meta_msg_id ?? null,
      business_phone_id: cv?.metadata?.phone_number_id ?? null,
      name: contact?.profile?.name ?? null,
      content: { type: "text", text: "", media: null, raw: {} },
      status,
      timestamps: {
        created_at: now,
        updated_at: now,
        message_at: when ?? now,
        sent_at: status === "sent" ? when ?? now : undefined,
        delivered_at: status === "delivered" ? when ?? now : undefined,
        read_at: status === "read" ? when ?? now : undefined
      },
      messaging_product: "whatsapp",
      chat_key: wa_id
    };

    // Upsert placeholder message to DB
    await MessageModel.updateOne(
      { message_id: st.id },
      { $setOnInsert: placeholder, $set: setFields },
      { upsert: true }
    );
    doc = await MessageModel.findOne({ message_id: st.id }).lean<MessageDoc>();
  }

  // Emit update event for clients
  if (doc) emitUpdated(doc);
  return doc!;
}

/**
 * Retrieves a list of chat summaries.
 * Aggregates messages by wa_id, sorting by last message timestamp descending.
 * Includes last message text, status, direction, and an unread count placeholder.
 * 
 * @returns Array of chat summaries with last message info
 */
export async function listChats(): Promise<Array<any>> {
  const pipeline: PipelineStage[] = [
    { $sort: { "timestamps.message_at": 1 } },
    {
      $group: {
        _id: "$wa_id",
        lastDoc: { $last: "$$ROOT" },
        name: { $last: "$name" }
      }
    },
    {
      $project: {
        _id: 0,
        wa_id: "$_id",
        name: "$name",
        last_message: {
          text: "$lastDoc.content.text",
          status: "$lastDoc.status",
          direction: "$lastDoc.direction",
          at: "$lastDoc.timestamps.message_at"
        },
        last_message_at: "$lastDoc.timestamps.message_at",
        unread: { $literal: 0 }
      }
    },
    { $sort: { last_message_at: -1 } }
  ];

  const rows = await MessageModel.aggregate(pipeline).exec(); // Use .exec() for promise + TS

  return rows;
}

/**
 * Retrieves paginated messages for a specific WhatsApp ID (chat).
 * Supports cursor-based pagination using message_at timestamp.
 * Returns messages sorted oldest to newest.
 * 
 * @param wa_id - WhatsApp chat ID
 * @param limit - max number of messages to retrieve
 * @param cursor - ISO date string to paginate messages older than this date
 * @returns Object containing messages and nextCursor for pagination
 */
export async function getMessages(wa_id: string, limit = 50, cursor?: string) {
  const query: any = { wa_id };
  if (cursor) {
    const d = new Date(cursor);
    query["timestamps.message_at"] = { $lt: d }; // get messages before cursor date
  }

  // Find messages sorted by message_at descending (newest first)
  const docs = await MessageModel.find(query)
    .sort({ "timestamps.message_at": -1 })
    .limit(limit)
    .lean<MessageDoc[]>();

  // If we got max limit, calculate nextCursor as last message's timestamp
  const nextCursor =
    docs.length === limit ? docs[docs.length - 1]?.timestamps?.message_at : undefined;

  // Reverse to oldest first before returning
  return {
    items: docs.reverse(),
    nextCursor: nextCursor ? nextCursor.toISOString() : null
  };
}

/**
 * Creates a new outgoing message locally with a generated message_id.
 * Emits created event after insertion.
 * 
 * @param wa_id - WhatsApp chat ID to send the message to
 * @param text - message text content
 * @param name - optional contact name
 * @returns the newly created message document
 */
export async function createOutgoingMessage(wa_id: string, text: string, name?: string | null) {
  const now = new Date();
  const doc: Omit<MessageDoc, "_id"> = {
    wa_id,
    direction: "out",
    message_id: "local-" + uuidv4(), // generate unique local ID
    business_phone_id: "",
    meta_msg_id: "",
    name: name ?? "",
    content: { type: "text", text, media: null, raw: { local: true } },
    status: "initiated",
    timestamps: { created_at: now, updated_at: now, message_at: now, sent_at: now },
    chat_key: wa_id,
    messaging_product: "whatsapp"
  };

  // Insert new message into MongoDB
  const created = await MessageModel.create(doc);
  // Convert to plain JS object and emit socket event
  const lean = created.toObject() as MessageDoc;
  emitCreated(lean);
  return lean;
}
