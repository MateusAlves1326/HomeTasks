import { NextFunction, Request, Response } from "express";
import { login, registerParent } from "../services/authService";

type RegisterBody = {
  name: string;
  email: string;
  password: string;
};

type LoginBody = {
  email: string;
  password: string;
};

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { user, token } = await registerParent(req.validatedBody as RegisterBody);
    res.status(201).json({ user, token });
  } catch (error) {
    next(error);
  }
}

export async function loginController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { user, token } = await login(req.validatedBody as LoginBody);
    res.status(200).json({ user, token });
  } catch (error) {
    next(error);
  }
}
