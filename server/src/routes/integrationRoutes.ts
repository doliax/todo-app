import { Router } from "express";
import { integrationController } from "../controllers/integrationController.js";
import { validate } from "../middleware/validate.js";
import { airtableExportSchema } from "../schemas/integrationSchemas.js";

export const integrationRoutes = Router();

integrationRoutes.get("/", integrationController.status);
integrationRoutes.post(
  "/airtable/projects/:projectId/export",
  validate(airtableExportSchema),
  integrationController.exportToAirtable,
);
