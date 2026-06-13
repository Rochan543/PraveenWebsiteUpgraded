import { type Request, type Response, type NextFunction } from "express";
import { logger } from "../lib/logger";

export function globalErrorHandler(
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  const status = err.status ?? err.statusCode ?? 500;

  logger.error({
    err,
    req: { method: req.method, url: req.url?.split("?")[0] },
  }, "Unhandled error");

  if (status >= 500) {
    res.status(500).json({ error: "Internal server error" });
  } else {
    res.status(status).json({ error: err.message || "Bad request" });
  }
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
}
