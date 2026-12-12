
import request from "supertest";

import { createApp } from "../../src/app.js";
import {
  connectDB,
  disconnectDB,
} from "../../src/config/database.js";

const app = createApp();

beforeAll(async () => {
  // First test database disconnected state mein chalega.
  await disconnectDB();
});

afterAll(async () => {
  // Tests complete hone par database connection close karo.
  await disconnectDB();
});

describe("Application and health routes", () => {
  test("GET / returns API running status", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: {
        name: "MCRS API",
        status: "running",
      },
    });
  });

  test("GET /api/health returns 503 when database is disconnected", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: "DATABASE_UNAVAILABLE",
        message: "Database is not connected",
      },
    });
  });

  test("unknown route returns 404 error envelope", async () => {
    const response = await request(app).get("/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "Route GET /does-not-exist not found",
      },
    });
  });

  test("invalid JSON returns 400 INVALID_JSON", async () => {
    const response = await request(app)
      .post("/test-json")
      .set("Content-Type", "application/json")
      .send("{ invalid json");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Request body contains invalid JSON",
      },
    });
  });

  test(
    "GET /api/health returns 200 when test database is connected",
    async () => {
      await connectDB();

      const response = await request(app).get("/api/health");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe("ok");
      expect(response.body.data.database).toBe("connected");
      expect(response.body.data.environment).toBe("test");
      expect(response.body.data.timestamp).toBeDefined();

      expect(
        Number.isNaN(Date.parse(response.body.data.timestamp))
      ).toBe(false);
    },
    20000
  );
});
