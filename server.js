const cors = require("cors");
const dotenv = require("dotenv");
const express = require("express");

const { closePool, healthCheck } = require("./db");
const checkoutRouter = require("./routes/checkout");
const designsRouter = require("./routes/designs");
const stripeWebhookRouter = require("./routes/stripeWebhook");

dotenv.config();

const app = express();
const port = Number.parseInt(process.env.PORT || "4000", 10);
const nodeEnv = process.env.NODE_ENV || "development";
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY === "true");

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      const error = new Error("Origin is not allowed by CORS");
      error.statusCode = 403;
      error.code = "CORS_ORIGIN_DENIED";
      callback(error);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  })
);

app.use("/api", stripeWebhookRouter);

app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || "2mb" }));
app.use(express.urlencoded({ extended: true, limit: process.env.URLENCODED_BODY_LIMIT || "2mb" }));

app.get("/health", async (req, res, next) => {
  try {
    const database = await healthCheck();

    res.status(200).json({
      status: "ok",
      service: "auraspaces-api",
      environment: nodeEnv,
      database,
    });
  } catch (error) {
    next(error);
  }
});

app.use("/api", checkoutRouter);
app.use("/api", designsRouter);

app.use("/api", (req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "API route not found",
    },
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Route not found",
    },
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  const publicMessage = statusCode >= 500 ? "Internal server error" : error.message;

  console.error("Request failed", {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    message: error.message,
    stack: nodeEnv === "production" ? undefined : error.stack,
  });

  res.status(statusCode).json({
    error: {
      code: error.code || "INTERNAL_SERVER_ERROR",
      message: publicMessage,
    },
  });
});

const server = app.listen(port, () => {
  console.log(`AuraSpaces API listening on http://localhost:${port}`);
});

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down AuraSpaces API...`);

  server.close(async (error) => {
    if (error) {
      console.error("HTTP server shutdown failed", error);
      process.exit(1);
    }

    try {
      await closePool();
      process.exit(0);
    } catch (poolError) {
      console.error("PostgreSQL pool shutdown failed", poolError);
      process.exit(1);
    }
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection", reason);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught exception", error);
  shutdown("uncaughtException");
});

module.exports = app;
