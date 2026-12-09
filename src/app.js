import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import healthRoutes from "./modules/health/health.routes.js";

import {
  notFoundHandler,
  errorHandler,
} from "./middleware/error.middleware.js";

const createApp = () => {
  const app = express();

  // Security
  app.use(helmet());

  // CORS
  app.use(
    cors({
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    })
  );

  // Request parsing
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));

  // Request logging
  if (process.env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
  }

  // Root route
  app.get("/", (req, res) => {
    res.status(200).json({
      success: true,
      message: "Multi-Client Review Management API",
    });
  });

  // Health route
  app.use("/api/health", healthRoutes);

  // 404 and error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

export default createApp;