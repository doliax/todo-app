import { Router } from "express";
import { subtaskController } from "../controllers/subtaskController.js";
import { validate } from "../middleware/validate.js";
import {
  createSubtaskSchema,
  listSubtasksSchema,
  subtaskIdSchema,
  updateSubtaskSchema,
} from "../schemas/subtaskSchemas.js";

export const subtaskRoutes = Router({ mergeParams: true });

subtaskRoutes.get("/", validate(listSubtasksSchema), subtaskController.list);
subtaskRoutes.post("/", validate(createSubtaskSchema), subtaskController.create);
subtaskRoutes.patch("/:id", validate(updateSubtaskSchema), subtaskController.update);
subtaskRoutes.delete("/:id", validate(subtaskIdSchema), subtaskController.remove);
