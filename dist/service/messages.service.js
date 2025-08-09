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
exports.toDateSec = toDateSec;
exports.upsertInboundOrOutboundMessage = upsertInboundOrOutboundMessage;
exports.applyStatusUpdate = applyStatusUpdate;
exports.listChats = listChats;
exports.getMessages = getMessages;
exports.createOutgoingMessage = createOutgoingMessage;
const uuid_1 = require("uuid");
const messages_model_js_1 = require("../models/messages.model.js");
/**
 * Converts a string representing seconds since epoch to a JavaScript Date object.
 * Returns undefined if input is missing or invalid.
 * @param secStr - string representing seconds since UNIX epoch
 */
function toDateSec(secStr) {
    if (!secStr)
        return undefined;
    const n = Number(secStr);
    if (Number.isNaN(n))
        return undefined;
    return new Date(n * 1000); // convert seconds to milliseconds
}
/**
 * Emits a socket event notifying clients a message was created.
 * Sends the message document to the room named after the WhatsApp ID.
 
 */
function emitCreated(doc) {
    var _a;
    (_a = global.io) === null || _a === void 0 ? void 0 : _a.to(`wa:${doc.wa_id}`).emit("message:created", doc);
}
/**
 * Emits a socket event notifying clients a message was updated.
 * Sends the message ID and the updated fields.
 
 */
function emitUpdated(doc) {
    var _a;
    (_a = global.io) === null || _a === void 0 ? void 0 : _a.to(`wa:${doc.wa_id}`).emit("message:updated", {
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
function upsertInboundOrOutboundMessage(opts) {
    return __awaiter(this, void 0, void 0, function* () {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q;
        const cv = opts.changeValue;
        const msg = opts.msg;
        // Extract business phone info from metadata if available
        const business_phone_id = (_b = (_a = cv === null || cv === void 0 ? void 0 : cv.metadata) === null || _a === void 0 ? void 0 : _a.phone_number_id) !== null && _b !== void 0 ? _b : null;
        const display_phone = (_d = (_c = cv === null || cv === void 0 ? void 0 : cv.metadata) === null || _c === void 0 ? void 0 : _c.display_phone_number) !== null && _d !== void 0 ? _d : null;
        // Extract contact array from changeValue contacts
        const contact = Array.isArray(cv === null || cv === void 0 ? void 0 : cv.contacts) ? cv.contacts : undefined;
        // Extract contact name if present
        console.log("contact", contact);
        const name = (_g = (_f = (_e = contact === null || contact === void 0 ? void 0 : contact[0]) === null || _e === void 0 ? void 0 : _e.profile) === null || _f === void 0 ? void 0 : _f.name) !== null && _g !== void 0 ? _g : null;
        console.log("name", name);
        // Identify if message is outbound by comparing 'from' field to display phone number
        const from = msg.from;
        const isOutbound = display_phone && from === display_phone;
        // Determine WhatsApp ID: either from contact or from fields based on outbound/inbound
        const wa_id = (contact === null || contact === void 0 ? void 0 : contact.wa_id) || (isOutbound ? ((_k = (_j = (_h = cv === null || cv === void 0 ? void 0 : cv.statuses) === null || _h === void 0 ? void 0 : _h[0]) === null || _j === void 0 ? void 0 : _j.recipient_id) !== null && _k !== void 0 ? _k : "") : from);
        const messaging_product = (_l = cv === null || cv === void 0 ? void 0 : cv.messaging_product) !== null && _l !== void 0 ? _l : "whatsapp";
        const now = new Date();
        // Compose the message document for MongoDB
        const doc = {
            wa_id,
            direction: isOutbound ? "out" : "in",
            message_id: msg.id,
            meta_msg_id: (_m = msg.meta_msg_id) !== null && _m !== void 0 ? _m : null,
            business_phone_id: business_phone_id !== null && business_phone_id !== void 0 ? business_phone_id : "",
            name: name !== null && name !== void 0 ? name : "",
            content: {
                type: msg.type,
                text: (_p = (_o = msg.text) === null || _o === void 0 ? void 0 : _o.body) !== null && _p !== void 0 ? _p : null,
                media: null, // can be enhanced to include media info
                raw: msg
            },
            status: isOutbound ? "sent" : "ok",
            messaging_product: messaging_product !== null && messaging_product !== void 0 ? messaging_product : "whatsapp",
            timestamps: {
                created_at: now,
                updated_at: now,
                message_at: (_q = toDateSec(msg.timestamp)) !== null && _q !== void 0 ? _q : now
            },
            chat_key: wa_id
        };
        // Upsert message by message_id; $setOnInsert avoids duplicates on insert
        const res = yield messages_model_js_1.MessageModel.findOneAndUpdate({ message_id: doc.message_id }, { $setOnInsert: doc }, { new: true, upsert: true }).lean();
        // Check if it was newly inserted by comparing timestamps (naive check)
        const existing = yield messages_model_js_1.MessageModel.findOne({ message_id: doc.message_id }).lean();
        if (existing && existing.timestamps.created_at.getTime() === now.getTime()) {
            // New insert detected; emit created event
            emitCreated(existing);
            return existing;
        }
        // Otherwise return existing document
        return existing;
    });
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
function applyStatusUpdate(cv, st) {
    return __awaiter(this, void 0, void 0, function* () {
        var _a, _b, _c, _d, _e, _f, _g, _h;
        // Map raw status string to defined Status enum
        const statusMap = {
            sent: "sent",
            delivered: "delivered",
            read: "read",
            failed: "failed"
        };
        const status = (_a = statusMap[st.status]) !== null && _a !== void 0 ? _a : "sent";
        // Prepare fields to update in DB
        const setFields = {
            status,
            "timestamps.updated_at": new Date()
        };
        // Convert timestamp string to Date
        const when = toDateSec(st.timestamp);
        // Set specific timestamp fields based on status type
        if (status === "sent")
            setFields["timestamps.sent_at"] = when !== null && when !== void 0 ? when : new Date();
        if (status === "delivered")
            setFields["timestamps.delivered_at"] = when !== null && when !== void 0 ? when : new Date();
        if (status === "read")
            setFields["timestamps.read_at"] = when !== null && when !== void 0 ? when : new Date();
        // Try updating existing message by message_id
        let doc = yield messages_model_js_1.MessageModel.findOneAndUpdate({ message_id: st.id }, { $set: setFields }, { new: true }).lean();
        // If no document found, create a placeholder message
        if (!doc) {
            const contact = Array.isArray(cv === null || cv === void 0 ? void 0 : cv.contacts) ? cv.contacts : undefined;
            const wa_id = (_c = (_b = st.recipient_id) !== null && _b !== void 0 ? _b : contact === null || contact === void 0 ? void 0 : contact.wa_id) !== null && _c !== void 0 ? _c : "unknown";
            const now = new Date();
            const placeholder = {
                wa_id,
                direction: "out",
                message_id: st.id,
                meta_msg_id: (_d = st.meta_msg_id) !== null && _d !== void 0 ? _d : null,
                business_phone_id: (_f = (_e = cv === null || cv === void 0 ? void 0 : cv.metadata) === null || _e === void 0 ? void 0 : _e.phone_number_id) !== null && _f !== void 0 ? _f : null,
                name: (_h = (_g = contact === null || contact === void 0 ? void 0 : contact.profile) === null || _g === void 0 ? void 0 : _g.name) !== null && _h !== void 0 ? _h : null,
                content: { type: "text", text: "", media: null, raw: {} },
                status,
                timestamps: {
                    created_at: now,
                    updated_at: now,
                    message_at: when !== null && when !== void 0 ? when : now,
                    sent_at: status === "sent" ? when !== null && when !== void 0 ? when : now : undefined,
                    delivered_at: status === "delivered" ? when !== null && when !== void 0 ? when : now : undefined,
                    read_at: status === "read" ? when !== null && when !== void 0 ? when : now : undefined
                },
                messaging_product: "whatsapp",
                chat_key: wa_id
            };
            // Upsert placeholder message to DB
            yield messages_model_js_1.MessageModel.updateOne({ message_id: st.id }, { $setOnInsert: placeholder, $set: setFields }, { upsert: true });
            doc = yield messages_model_js_1.MessageModel.findOne({ message_id: st.id }).lean();
        }
        // Emit update event for clients
        if (doc)
            emitUpdated(doc);
        return doc;
    });
}
/**
 * Retrieves a list of chat summaries.
 * Aggregates messages by wa_id, sorting by last message timestamp descending.
 * Includes last message text, status, direction, and an unread count placeholder.
 *
 * @returns Array of chat summaries with last message info
 */
function listChats() {
    return __awaiter(this, void 0, void 0, function* () {
        const pipeline = [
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
        const rows = yield messages_model_js_1.MessageModel.aggregate(pipeline).exec(); // Use .exec() for promise + TS
        return rows;
    });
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
function getMessages(wa_id_1) {
    return __awaiter(this, arguments, void 0, function* (wa_id, limit = 50, cursor) {
        var _a, _b;
        const query = { wa_id };
        if (cursor) {
            const d = new Date(cursor);
            query["timestamps.message_at"] = { $lt: d }; // get messages before cursor date
        }
        // Find messages sorted by message_at descending (newest first)
        const docs = yield messages_model_js_1.MessageModel.find(query)
            .sort({ "timestamps.message_at": -1 })
            .limit(limit)
            .lean();
        // If we got max limit, calculate nextCursor as last message's timestamp
        const nextCursor = docs.length === limit ? (_b = (_a = docs[docs.length - 1]) === null || _a === void 0 ? void 0 : _a.timestamps) === null || _b === void 0 ? void 0 : _b.message_at : undefined;
        // Reverse to oldest first before returning
        return {
            items: docs.reverse(),
            nextCursor: nextCursor ? nextCursor.toISOString() : null
        };
    });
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
function createOutgoingMessage(wa_id, text, name) {
    return __awaiter(this, void 0, void 0, function* () {
        const now = new Date();
        const doc = {
            wa_id,
            direction: "out",
            message_id: "local-" + (0, uuid_1.v4)(), // generate unique local ID
            business_phone_id: "",
            meta_msg_id: "",
            name: name !== null && name !== void 0 ? name : "",
            content: { type: "text", text, media: null, raw: { local: true } },
            status: "initiated",
            timestamps: { created_at: now, updated_at: now, message_at: now, sent_at: now },
            chat_key: wa_id,
            messaging_product: "whatsapp"
        };
        // Insert new message into MongoDB
        const created = yield messages_model_js_1.MessageModel.create(doc);
        // Convert to plain JS object and emit socket event
        const lean = created.toObject();
        emitCreated(lean);
        return lean;
    });
}
