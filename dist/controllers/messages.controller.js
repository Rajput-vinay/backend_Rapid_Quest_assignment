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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostMessage = exports.PostMessageSchema = exports.GetChatMessage = exports.GetChatMessagesSchema = exports.GetChats = void 0;
const zod_1 = __importDefault(require("zod"));
const http_1 = require("../utils/http");
const messages_service_1 = require("../service/messages.service");
/**
 * Handler to get the list of chat summaries.
 */
const GetChats = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const data = yield (0, messages_service_1.listChats)();
    return res.json((0, http_1.ok)(data));
});
exports.GetChats = GetChats;
/**
 * Zod schema to validate params and query for getting chat messages.
 */
exports.GetChatMessagesSchema = zod_1.default.object({
    params: zod_1.default.object({ wa_id: zod_1.default.string() }),
    query: zod_1.default.object({
        limit: zod_1.default.string().optional(),
        cursor: zod_1.default.string().optional(),
    }),
});
/**
 * Handler to get paginated messages for a specific chat (wa_id).
 
 */
const GetChatMessage = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { wa_id } = req.params;
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const cursor = req.query.cursor;
    const data = yield (0, messages_service_1.getMessages)(wa_id, limit, cursor);
    return res.json((0, http_1.ok)(data));
});
exports.GetChatMessage = GetChatMessage;
/**
 * Zod schema to validate parameters and body for posting a new message.

 */
exports.PostMessageSchema = zod_1.default.object({
    params: zod_1.default.object({ wa_id: zod_1.default.string() }),
    body: zod_1.default.object({
        text: zod_1.default.string().min(1, "text is required"),
        name: zod_1.default.string().optional(),
    }),
});
/**
 * Handler to post (create) a new outgoing message to a specific chat.
 * Extracts wa_id from route params and text, name from request body.
 * Calls service to create message and returns the created message data.
 
 */
const PostMessage = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { wa_id } = req.params;
    const { text, name } = req.body;
    const doc = yield (0, messages_service_1.createOutgoingMessage)(wa_id, text, name);
    return res.json((0, http_1.ok)(doc));
});
exports.PostMessage = PostMessage;
