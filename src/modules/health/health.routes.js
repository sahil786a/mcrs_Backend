
import express from "express";
import mongoose from "mongoose";
import { env } from "../../config/env.js";

const router = express.Router();

router.get("/", (req, res) => {
  const isDatabaseConnected = mongoose.connection.readyState === 1;

  if (!isDatabaseConnected) {
    return res.status(503).json({
      success: false,
      error: {
        code: "DATABASE_UNAVAILABLE",
        message: "Database is not connected",
      },
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      status: "ok",
      database: "connected",
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
