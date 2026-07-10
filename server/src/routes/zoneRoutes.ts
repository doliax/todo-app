import { Router } from "express";
import { zoneController } from "../controllers/zoneController.js";
import { validate } from "../middleware/validate.js";
import { createReviewSchema } from "../schemas/reviewSchemas.js";
import { zoneIdSchema } from "../schemas/zoneSchemas.js";

export const zoneRoutes = Router();

zoneRoutes.get("/", zoneController.list);
zoneRoutes.get("/:id", validate(zoneIdSchema), zoneController.get);
zoneRoutes.get("/:id/reviews", validate(zoneIdSchema), zoneController.listReviews);
zoneRoutes.post("/:id/reviews", validate(createReviewSchema), zoneController.createReview);
