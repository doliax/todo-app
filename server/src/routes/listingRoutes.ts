import { Router } from "express";
import { listingController } from "../controllers/listingController.js";
import { validate } from "../middleware/validate.js";
import {
  createListingSchema,
  listingIdSchema,
  searchListingsSchema,
  updateListingSchema,
} from "../schemas/listingSchemas.js";

export const listingRoutes = Router();

listingRoutes.get("/", validate(searchListingsSchema), listingController.search);
listingRoutes.post("/", validate(createListingSchema), listingController.create);
listingRoutes.get("/:id", validate(listingIdSchema), listingController.get);
listingRoutes.patch("/:id", validate(updateListingSchema), listingController.update);
listingRoutes.delete("/:id", validate(listingIdSchema), listingController.remove);
