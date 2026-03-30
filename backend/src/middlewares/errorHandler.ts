import { NextFunction, Request, Response } from "express";

type AppError = Error & {
  statusCode?: number;
  code?: string;
  detail?: string;
  table?: string;
  constraint?: string;
};

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: "Route not found"
  });
}

export function errorHandler(
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const statusCode = err.statusCode || 500;

  console.error("[ERROR]", {
    method: req.method,
    url: req.originalUrl,
    statusCode,
    message: err.message,
    code: err.code,
    detail: err.detail,
    table: err.table,
    constraint: err.constraint,
    stack: err.stack
  });

  res.status(statusCode).json({
    error: err.message || "Internal server error"
  });
}
