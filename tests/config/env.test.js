
let parseEnv;

beforeAll(async () => {
  // Ensure env.js can load in Jest test mode.
  process.env.MONGODB_URI ||= "mongodb://localhost:27017/multi_client_review_system";
  process.env.MONGODB_TEST_URI ||= "mongodb://localhost:27017/multi_client_review_system_test";
  process.env.JWT_SECRET ||= "test_secret_key_at_least_32_characters_long";

  const envModule = await import("../../src/config/env.js");
  parseEnv = envModule.parseEnv;
});

const validEnv = {
  NODE_ENV: "development",
  MONGODB_URI: "mongodb://localhost:27017/multi_client_review_system",
  JWT_SECRET: "test_secret_key_at_least_32_characters_long",
};

describe("Environment validation", () => {
  test("accepts valid environment variables and defaults", () => {
    const result = parseEnv(validEnv);

    expect(result.NODE_ENV).toBe("development");
    expect(result.PORT).toBe(5000);
    expect(result.JWT_EXPIRES_IN).toBe("7d");
    expect(result.CLIENT_URL).toBe("http://localhost:5173");
    expect(result.API_BASE_URL).toBe("http://localhost:5000");
    expect(result.MAX_LOGO_SIZE).toBe(2097152);
    expect(Object.isFrozen(result)).toBe(true);
  });

  test("rejects JWT_SECRET shorter than 32 characters", () => {
    expect(() =>
      parseEnv({
        ...validEnv,
        JWT_SECRET: "short-secret",
      })
    ).toThrow(/JWT_SECRET/);
  });

  test("rejects missing MONGODB_URI", () => {
    const { MONGODB_URI, ...missingUri } = validEnv;

    expect(() => parseEnv(missingUri)).toThrow(/MONGODB_URI/);
  });

  test("rejects invalid NODE_ENV", () => {
    expect(() =>
      parseEnv({
        ...validEnv,
        NODE_ENV: "staging",
      })
    ).toThrow(/NODE_ENV/);
  });

  test("requires MONGODB_TEST_URI in test environment", () => {
    expect(() =>
      parseEnv({
        ...validEnv,
        NODE_ENV: "test",
      })
    ).toThrow(/MONGODB_TEST_URI/);
  });

  test("rejects test database names not ending with _test", () => {
    expect(() =>
      parseEnv({
        ...validEnv,
        NODE_ENV: "test",
        MONGODB_TEST_URI:
          "mongodb://localhost:27017/multi_client_review_system",
      })
    ).toThrow(/_test/);
  });

  test("uses MONGODB_TEST_URI as MONGODB_URI in test environment", () => {
    const testDatabaseUri =
      "mongodb://localhost:27017/multi_client_review_system_test";

    const result = parseEnv({
      ...validEnv,
      NODE_ENV: "test",
      MONGODB_TEST_URI: testDatabaseUri,
    });

    expect(result.MONGODB_URI).toBe(testDatabaseUri);
  });
});
