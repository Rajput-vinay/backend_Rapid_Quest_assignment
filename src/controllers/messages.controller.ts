import z from "zod";
import { Request, Response } from "express";
import { ok } from "../utils/http";
import { listChats, getMessages, createOutgoingMessage } from "../service/messages.service";

/**
 * Handler to get the list of chat summaries.
 */
export const GetChats = async (req: Request, res: Response) => {
  const data = await listChats();
  return res.json(ok(data)); 
};

/**
 * Zod schema to validate params and query for getting chat messages.
 */
export const GetChatMessagesSchema = z.object({
  params: z.object({ wa_id: z.string() }),
  query: z.object({
    limit: z.string().optional(),
    cursor: z.string().optional(),
  }),
});

/**
 * Handler to get paginated messages for a specific chat (wa_id).
 
 */
export const GetChatMessage = async (req: Request, res: Response) => {
  const { wa_id } = req.params;
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const cursor = req.query.cursor as string | undefined;

  const data = await getMessages(wa_id, limit, cursor);
  return res.json(ok(data));
};

/**
 * Zod schema to validate parameters and body for posting a new message.

 */
export const PostMessageSchema = z.object({
  params: z.object({ wa_id: z.string() }),
  body: z.object({
    text: z.string().min(1, "text is required"),
    name: z.string().optional(),
  }),
});

/**
 * Handler to post (create) a new outgoing message to a specific chat.
 * Extracts wa_id from route params and text, name from request body.
 * Calls service to create message and returns the created message data.
 
 */
export const PostMessage = async (req: Request, res: Response) => {
  const { wa_id } = req.params;
  const { text, name } = req.body;

  const doc = await createOutgoingMessage(wa_id, text, name);
  return res.json(ok(doc));
};
