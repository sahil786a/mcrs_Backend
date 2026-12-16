
import dotenv from "dotenv";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce.number().default(5000),

  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

  MONGODB_TEST_URI: z.string().optional(),

  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters"),

  JWT_EXPIRES_IN: z.string().default("7d"),

  CLIENT_URL: z.string().default("http://localhost:5173"),

  API_BASE_URL: z.string().default("http://localhost:5000"),

  MAX_LOGO_SIZE: z.coerce.number().default(2097152),
});

const getDatabaseName = (uri) => {
  try {
    const parsedUrl = new URL(uri);
    return parsedUrl.pathname.replace(/^\/+/, "").split("/")[0].split("?")[0];
  } catch {
    return "";
  }
};

export const parseEnv = (source) => {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const variableNames = [
      ...new Set(
        result.error.issues.map((issue) => issue.path[0] || "UNKNOWN")
      ),
    ];

    throw new Error(
      `Environment validation failed: ${variableNames.join(", ")}`
    );
  }

  const config = result.data;

  if (config.NODE_ENV === "test") {
    if (!config.MONGODB_TEST_URI) {
      throw new Error(
        "Environment validation failed: MONGODB_TEST_URI is required"
      );
    }

    const databaseName = getDatabaseName(config.MONGODB_TEST_URI);

    if (!databaseName.endsWith("_test")) {
      throw new Error(
        "Environment validation failed: MONGODB_TEST_URI database name must end with _test"
      );
    }

    config.MONGODB_URI = config.MONGODB_TEST_URI;
  }

  return Object.freeze(config);
};

export const loadEnv = () => {
  dotenv.config();

  try {
    return parseEnv(process.env);
  } catch (error) {
    if (process.env.NODE_ENV === "test") {
      throw error;
    }

    console.error(error.message);
    process.exit(1);
  }
};

export const env = loadEnv();

export default env;
