import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors/AppError.js";
import { sessionRepository } from "../repositories/sessionRepository.js";
import { userRepository } from "../repositories/userRepository.js";
import { hashSessionToken } from "../utils/sessionToken.js";

export const SESSION_COOKIE_NAME = "sid";

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.signedCookies[SESSION_COOKIE_NAME] as string | undefined;
  if (!token) {
    next(new UnauthorizedError());
    return;
  }

  const session = sessionRepository.findById(hashSessionToken(token));
  if (!session || new Date(session.expiresAt).getTime() < Date.now()) {
    if (session) sessionRepository.deleteById(session.id);
    next(new UnauthorizedError());
    return;
  }

  const user = userRepository.findById(session.userId);
  if (!user) {
    next(new UnauthorizedError());
    return;
  }

  req.user = user;
  next();
}
