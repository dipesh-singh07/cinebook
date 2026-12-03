const rateLimit = require("express-rate-limit");

const skipInTests = () =>
  process.env.NODE_ENV === "test" && process.env.ENABLE_TEST_RATE_LIMIT !== "true";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTests,
  message: {
    message: "Too many authentication attempts. Please try again in 15 minutes.",
  },
});

const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 90,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTests,
  message: {
    message: "Too many booking requests. Please wait a moment and try again.",
  },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTests,
  message: {
    message: "Too many requests from this IP. Please slow down.",
  },
});

module.exports = { authLimiter, bookingLimiter, apiLimiter };
