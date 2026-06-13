import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { generalLimiter } from "./middlewares/rateLimiter";
import { globalErrorHandler, notFoundHandler } from "./middlewares/errorHandler";

const app: Express = express();

// Trust first proxy hop (Replit's reverse proxy)
app.set("trust proxy", 1);

// Security headers
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: false, // Vite dev proxy handles CSP
  }),
);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

app.use(cors({
  origin: true,
  credentials: true,
}));

// Body size limits (prevent large payload attacks)
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// General rate limiting
app.use("/api", generalLimiter);

app.use("/api", router);

// 404 and global error handlers (must be last)
app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;
