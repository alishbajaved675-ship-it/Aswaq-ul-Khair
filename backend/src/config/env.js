import "dotenv/config";

const requiredInProduction = ["DB_HOST", "DB_USER", "DB_NAME", "JWT_SECRET"];
if (process.env.NODE_ENV === "production") {
  const missing = requiredInProduction.filter((key) => !process.env[key]);
  if (missing.length)
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
}

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 5000),
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "aswaq_ul_khair",
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  },
  jwtSecret:
    process.env.JWT_SECRET || "development-only-change-this-secret-now",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
};
