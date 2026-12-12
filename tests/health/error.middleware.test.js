
import { jest } from "@jest/globals";
import express from "express";
import request from "supertest";


import {
  errorHandler,
} from "../../src/middleware/error.middleware.js";

describe("Global error middleware", () => {
  test("returns operational error status, code, message and details", async () => {
    const app = express();

    app.get("/test-error", (req, res, next) => {
      const error = new Error("Client validation failed");
      error.isOperational = true;
      error.statusCode = 422;
      error.code = "VALIDATION_ERROR";
      error.details = [
        { field: "name", message: "Name is required" },
      ];

      next(error);
    });

    app.use(errorHandler);

    const response = await request(app).get("/test-error");

    expect(response.status).toBe(422);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Client validation failed",
        details: [
          { field: "name", message: "Name is required" },
        ],
      },
    });
  });

  test("hides unknown error details and secrets but logs the error safely", async () => {
    const app = express();
    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const secret = "mongodb://admin:supersecret@cluster.example.com/database";

    app.get("/unknown-error", (req, res, next) => {
      next(new Error(`Database failed: ${secret}`));
    });

    app.use(errorHandler);

    try {
      const response = await request(app).get("/unknown-error");

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      });

      expect(JSON.stringify(response.body)).not.toContain(secret);
      expect(JSON.stringify(response.body)).not.toContain("supersecret");

      expect(consoleSpy).toHaveBeenCalled();

      const loggedData = JSON.stringify(consoleSpy.mock.calls);
      expect(loggedData).not.toContain("supersecret");
      expect(loggedData).toContain("[REDACTED]");
    } finally {
      consoleSpy.mockRestore();
    }
  });
});
