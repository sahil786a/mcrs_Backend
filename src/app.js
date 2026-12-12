
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { env } from "./config/env.js";
import healthRoutes from "./modules/health/health.routes.js";

import {
  notFoundHandler,
  errorHandler,
} from "./middleware/error.middleware.js";

export const createApp = () => {
  const app = express();

  // 1. Security
  app.use(helmet());

  // 2. CORS
  app.use(
    cors({
      origin: env.CLIENT_URL,
    })
  );

  // 3. Request parsing
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));

  // 4. Request logging (disabled during tests)
  if (env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
  }

  // 5. Root route
  app.get("/", (req, res) => {
    return res.status(200).json({
      success: true,
      data: {
        name: "MCRS API",
        status: "running",
      },
    });
  });

  // 6. Health routes
  app.use("/api/health", healthRoutes);

  // 7. Not found handler
  app.use(notFoundHandler);

  // 8. Global error handler (must remain last)
  app.use(errorHandler);

  return app;
};
