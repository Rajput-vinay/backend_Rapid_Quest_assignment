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
exports.DeleteContactSchema = exports.GetContacts = exports.CreateContactSchema = void 0;
exports.CreateContact = CreateContact;
exports.DeleteContact = DeleteContact;
// src/modules/contacts/contacts.controller.ts
const zod_1 = require("zod");
const contacts_model_1 = require("../models/contacts.model");
const http_1 = require("../utils/http");
exports.CreateContactSchema = zod_1.z.object({
    body: zod_1.z.object({
        wa_id: zod_1.z.string().min(6, "wa_id required"),
        name: zod_1.z.string().optional(),
        avatarUrl: zod_1.z.string().url().optional()
    })
});
function CreateContact(req, res) {
    return __awaiter(this, void 0, void 0, function* () {
        const { wa_id, name, avatarUrl } = req.body;
        const existing = yield contacts_model_1.ContactModel.findOne({ wa_id }).lean();
        if (existing)
            return res.json((0, http_1.ok)(existing));
        const doc = yield contacts_model_1.ContactModel.create({ wa_id, name: name !== null && name !== void 0 ? name : null, avatarUrl: avatarUrl !== null && avatarUrl !== void 0 ? avatarUrl : null });
        return res.json((0, http_1.ok)(doc.toObject()));
    });
}
const GetContacts = (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const items = yield contacts_model_1.ContactModel.find({}).sort({ name: 1, wa_id: 1 }).lean();
    return res.json((0, http_1.ok)(items));
});
exports.GetContacts = GetContacts;
exports.DeleteContactSchema = zod_1.z.object({
    params: zod_1.z.object({ wa_id: zod_1.z.string() })
});
function DeleteContact(req, res) {
    return __awaiter(this, void 0, void 0, function* () {
        const { wa_id } = req.params;
        yield contacts_model_1.ContactModel.deleteOne({ wa_id });
        return res.json((0, http_1.ok)({ deleted: true }));
    });
}
