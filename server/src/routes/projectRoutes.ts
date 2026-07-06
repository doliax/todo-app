import { Router } from "express";
import { projectController } from "../controllers/projectController.js";
import { validate } from "../middleware/validate.js";
import {
  createProjectSchema,
  projectIdSchema,
  updateProjectSchema,
} from "../schemas/projectSchemas.js";

export const projectRoutes = Router();

projectRoutes.get("/", projectController.list);
projectRoutes.post("/", validate(createProjectSchema), projectController.create);
projectRoutes.get("/:id", validate(projectIdSchema), projectController.get);
projectRoutes.patch("/:id", validate(updateProjectSchema), projectController.update);
projectRoutes.delete("/:id", validate(projectIdSchema), projectController.remove);
