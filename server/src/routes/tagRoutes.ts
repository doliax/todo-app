import { Router } from "express";
import { tagController } from "../controllers/tagController.js";
import { validate } from "../middleware/validate.js";
import { createTagSchema, tagIdSchema } from "../schemas/tagSchemas.js";

export const tagRoutes = Router();

tagRoutes.get("/", tagController.list);
tagRoutes.post("/", validate(createTagSchema), tagController.create);
tagRoutes.delete("/:id", validate(tagIdSchema), tagController.remove);
