import { NextFunction, Request, Response } from "express";
import { verifyToken } from "../utils/jwt";

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    res.status(401).json({ error: "Missing access token" });
    return;
  }

  try {
    const payload = verifyToken(token);
    req.user = {
      id: Number(payload.sub),
      family_id: Number(payload.family_id),
      role: payload.role,
      email: payload.email
    };

    next();
  } catch (_error) {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireParent(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== "parent") {
    res.status(403).json({ error: "Only parent can perform this action" });
    return;
  }

  next();
}
