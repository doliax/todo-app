import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { SESSION_COOKIE_NAME } from "../middleware/requireAuth.js";
import { authService } from "../services/authService.js";

function setSessionCookie(res: Response, token: string, expiresAt: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    signed: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    expires: new Date(expiresAt),
  });
}

export const authController = {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password, displayName } = req.body;
      const { user, token, expiresAt } = await authService.register(email, password, displayName);
      setSessionCookie(res, token, expiresAt);
      res.status(201).json(user);
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const { user, token, expiresAt } = await authService.login(email, password);
      setSessionCookie(res, token, expiresAt);
      res.json(user);
    } catch (err) {
      next(err);
    }
  },

  logout(req: Request, res: Response): void {
    const token = req.signedCookies[SESSION_COOKIE_NAME] as string | undefined;
    if (token) authService.logout(token);
    res.clearCookie(SESSION_COOKIE_NAME);
    res.status(204).end();
  },

  me(req: Request, res: Response): void {
    res.json(req.user);
  },
};
