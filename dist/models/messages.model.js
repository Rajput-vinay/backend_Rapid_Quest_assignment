"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageModel = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const ContentSchema = new mongoose_1.Schema({
    type: { type: String, required: true },
    text: { type: String, default: null },
    media: {
        url: String,
        mime_type: String,
        caption: String,
    },
    raw: { type: mongoose_1.Schema.Types.Mixed, required: true },
}, { _id: false });
const TimestampsSchema = new mongoose_1.Schema({
    created_at: { type: Date, required: true },
    updated_at: { type: Date, required: true },
    message_at: { type: Date },
    sent_at: { type: Date },
    delivered_at: { type: Date },
    read_at: { type: Date },
}, { _id: false });
const MessageSchema = new mongoose_1.Schema({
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
}, {
    collection: "processed_messages",
});
// Compound index for sorting within a chat
MessageSchema.index({ wa_id: 1, "timestamps.message_at": 1 });
MessageSchema.index({ "timestamps.updated_at": -1 });
exports.MessageModel = mongoose_1.default.model("Message", MessageSchema);
