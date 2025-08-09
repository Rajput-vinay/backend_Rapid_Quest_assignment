import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { fail } from "../utils/http.js";

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (process.env.NODE_ENV !== "production") {
    console.error(err);
  }

  if (err instanceof ZodError) {
    return res.status(400).json(fail(err.issues.map(e => e.message).join("; ")));
  }

  const status = err.statusCode || 500;
  const msg = err.message || "Internal Server Error";
  return res.status(status).json(fail(msg));
}
