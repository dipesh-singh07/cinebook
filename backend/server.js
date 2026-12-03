const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const express = require("express");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const helmet = require("helmet");

const { connectDB } = require("./config/db");
const { seedDatabase } = require("./seed/seed");
const { getAllowedOrigins, validateEnv } = require("./utils/env");
const { apiLimiter } = require("./middleware/rateLimitMiddleware");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const movieRoutes = require("./routes/movieRoutes");
const theatreRoutes = require("./routes/theatreRoutes");
const showRoutes = require("./routes/showRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const PORT = process.env.PORT || 5001;

app.set("trust proxy", 1);

// Security & core middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowed = getAllowedOrigins();
      const normalized = origin.replace(/\/+$/, "");
      if (allowed.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error("CORS policy: Origin not allowed"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check
app.get("/api/health", (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.status(isDbConnected ? 200 : 503).json({
    status: isDbConnected ? "ok" : "degraded",
    service: "cinebook-api",
    db: isDbConnected ? "connected" : "disconnected",
  });
});

// Rate limit API endpoints
app.use("/api", apiLimiter);

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/movies", movieRoutes);
app.use("/api/theatres", theatreRoutes);
app.use("/api/shows", showRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);

app.get("/", (req, res) => {
  res.json({ message: "CineBook API Server Running" });
});

// Centralized error handling
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    validateEnv({ requireMongo: true });
    await connectDB();
    try {
      await seedDatabase({ onlyIfEmpty: true });
    } catch (seedError) {
      console.error("Startup auto-seed warning:", seedError.message);
    }
    app.listen(PORT, () => {
      console.log(`CineBook server listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start CineBook server:", error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
