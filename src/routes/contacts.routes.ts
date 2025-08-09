
import { Router } from "express";



import { CreateContact, CreateContactSchema, DeleteContact, DeleteContactSchema, GetContacts } from "../controllers/contacts.controller";
import { validate } from "../middleware/validate.js";

const router = Router();

router.get("/contacts", GetContacts);
router.post("/contacts", validate(CreateContactSchema), CreateContact);
router.delete("/contacts/:wa_id", validate(DeleteContactSchema), DeleteContact);

export default router;
