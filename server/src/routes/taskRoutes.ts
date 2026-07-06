import { Router } from "express";
import { taskController } from "../controllers/taskController.js";
import { validate } from "../middleware/validate.js";
import { createTaskSchema, taskIdSchema, updateTaskSchema } from "../schemas/taskSchemas.js";

export const taskRoutes = Router();

taskRoutes.get("/", taskController.list);
taskRoutes.post("/", validate(createTaskSchema), taskController.create);
taskRoutes.patch("/:id", validate(updateTaskSchema), taskController.update);
taskRoutes.delete("/:id", validate(taskIdSchema), taskController.remove);
