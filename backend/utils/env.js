const getAllowedOrigins = () => {
  const raw = process.env.CLIENT_URL || "http://localhost:5173";
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
};

const validateEnv = ({ requireMongo = true } = {}) => {
  const missing = [];

  if (requireMongo && !process.env.MONGO_URI && !process.env.MONGO_URL) {
    missing.push("MONGO_URI");
  }
  if (!process.env.JWT_SECRET) {
    missing.push("JWT_SECRET");
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(", ")}`);
  }

  if (process.env.NODE_ENV === "production" && process.env.JWT_SECRET.length < 16) {
    throw new Error("JWT_SECRET must be at least 16 characters long in production");
  }
};

module.exports = { getAllowedOrigins, validateEnv };
