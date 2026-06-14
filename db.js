const { Pool } = require("pg");

require("dotenv").config();

function parseInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseBoolean(value, fallback = false) {
  if (value === undefined) {
    return fallback;
  }

  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
}

const connectionString = process.env.DATABASE_URL;

const poolConfig = connectionString
  ? { connectionString }
  : {
      host: process.env.PGHOST || "localhost",
      port: parseInteger(process.env.PGPORT, 5432),
      database: process.env.PGDATABASE || "auraspaces",
      user: process.env.PGUSER || "postgres",
      password: process.env.PGPASSWORD,
    };

const pool = new Pool({
  ...poolConfig,
  max: parseInteger(process.env.PG_POOL_MAX, 10),
  min: parseInteger(process.env.PG_POOL_MIN, 0),
  idleTimeoutMillis: parseInteger(process.env.PG_IDLE_TIMEOUT_MS, 30000),
  connectionTimeoutMillis: parseInteger(process.env.PG_CONNECTION_TIMEOUT_MS, 5000),
  maxLifetimeSeconds: parseInteger(process.env.PG_MAX_LIFETIME_SECONDS, 0),
  allowExitOnIdle: parseBoolean(process.env.PG_ALLOW_EXIT_ON_IDLE, false),
  ssl: parseBoolean(process.env.PGSSL, false)
    ? { rejectUnauthorized: parseBoolean(process.env.PGSSL_REJECT_UNAUTHORIZED, true) }
    : undefined,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error", {
    message: error.message,
    code: error.code,
  });
});

async function query(text, params) {
  const startedAt = Date.now();

  try {
    return await pool.query(text, params);
  } catch (error) {
    console.error("PostgreSQL query failed", {
      durationMs: Date.now() - startedAt,
      message: error.message,
      code: error.code,
    });
    throw error;
  }
}

async function healthCheck() {
  const result = await query("select now() as server_time");
  return result.rows[0];
}

async function closePool() {
  await pool.end();
}

module.exports = {
  pool,
  query,
  healthCheck,
  closePool,
};
