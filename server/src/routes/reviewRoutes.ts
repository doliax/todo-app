import { Router } from "express";
import { reviewController } from "../controllers/reviewController.js";
import { validate } from "../middleware/validate.js";
import { reviewIdSchema, updateReviewSchema } from "../schemas/reviewSchemas.js";

export const reviewRoutes = Router();

reviewRoutes.patch("/:id", validate(updateReviewSchema), reviewController.update);
reviewRoutes.delete("/:id", validate(reviewIdSchema), reviewController.remove);
