// src/modules/contacts/contacts.controller.ts
import { z } from "zod";
import { Request, Response } from "express";
import { ContactModel } from "../models/contacts.model";
import { ok } from "../utils/http";


export const CreateContactSchema = z.object({
  body: z.object({
    wa_id: z.string().min(6, "wa_id required"),
    name: z.string().optional(),
    avatarUrl: z.string().url().optional()
  })
});

export async function CreateContact(req: Request, res: Response) {
  const { wa_id, name, avatarUrl } = req.body;
  const existing = await ContactModel.findOne({ wa_id }).lean();
  if (existing) return res.json(ok(existing));
  
  const doc = await ContactModel.create({ wa_id, name: name ?? null, avatarUrl: avatarUrl ?? null });
  return res.json(ok(doc.toObject()));
}

export const GetContacts = async (_req: Request, res: Response) => {
  const items = await ContactModel.find({}).sort({ name: 1, wa_id: 1 }).lean();
  return res.json(ok(items));
};

export const DeleteContactSchema = z.object({
  params: z.object({ wa_id: z.string() })
});

export async function DeleteContact(req: Request, res: Response) {
  const { wa_id } = req.params;
  await ContactModel.deleteOne({ wa_id });
  return res.json(ok({ deleted: true }));
}
