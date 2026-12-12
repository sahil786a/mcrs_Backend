// import createApp from "./app.js";
import env from "./config/env.js";
import { connectDB, disconnectDB } from "./config/database.js";
import { createApp } from "./app.js";

const app = createApp();

let server;

const startServer = async () => {
  try {
    
    await connectDB();

    server = app.listen(env.PORT, () => {
      console.log("-----------------------------------");
      console.log("Multi-Client Review Backend Started");
      console.log(`Port: ${env.PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
      console.log(`URL: http://localhost:${env.PORT}`);
      console.log("-----------------------------------");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down...`);

  if (server) {
    server.close(async () => {
      try {
        await disconnectDB();
        process.exit(0);
      } catch (error) {
        console.error("Shutdown failed:", error.message);
        process.exit(1);
      }
    });
  } else {
    process.exit(0);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();