import "express";

declare global {
  namespace Express {
    interface AuthUser {
      id: number;
      family_id: number;
      role: "parent" | "child";
      email: string;
    }

    interface Request {
      user?: AuthUser;
      validatedBody?: unknown;
    }
  }
}

export {};
