import type { NextFunction, Request, Response } from "express";
import { airtableService } from "../services/airtableService.js";

export const integrationController = {
  status(_req: Request, res: Response): void {
    res.json({ airtable: { configured: airtableService.isConfigured() } });
  },

  async exportToAirtable(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const projectId = Number(req.params.projectId);
      res.json(await airtableService.exportProject(projectId, req.user!.id));
    } catch (err) {
      next(err);
    }
  },
};
