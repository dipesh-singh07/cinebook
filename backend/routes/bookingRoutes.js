const express = require("express");
const { body, param } = require("express-validator");
const {
  holdSeats,
  releaseHold,
  createBooking,
  cancelBooking,
  getMyBookings,
  getBookingById,
} = require("../controllers/bookingController");
const { protect } = require("../middleware/authMiddleware");
const { bookingLimiter } = require("../middleware/rateLimitMiddleware");
const { validateRequest } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.post(
  "/hold",
  bookingLimiter,
  [
    body("showId").isMongoId().withMessage("Valid showId is required"),
    body("seats")
      .isArray({ min: 1, max: 10 })
      .withMessage("Select between 1 and 10 seats"),
  ],
  validateRequest,
  holdSeats
);

router.delete(
  "/hold/:showId",
  [param("showId").isMongoId().withMessage("Invalid show ID")],
  validateRequest,
  releaseHold
);

router.post(
  "/",
  bookingLimiter,
  [
    body("showId").isMongoId().withMessage("Valid showId is required"),
    body("seats")
      .isArray({ min: 1, max: 10 })
      .withMessage("Select between 1 and 10 seats"),
    body("paymentMethod")
      .optional()
      .isIn(["UPI", "Card", "NetBanking", "Instant"])
      .withMessage("Invalid payment method"),
  ],
  validateRequest,
  createBooking
);

router.get("/my", getMyBookings);

router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid booking ID")],
  validateRequest,
  getBookingById
);

router.post(
  "/:id/cancel",
  [
    param("id").isMongoId().withMessage("Invalid booking ID"),
    body("reason").optional().isString().isLength({ max: 300 }).withMessage("Reason cannot exceed 300 characters"),
  ],
  validateRequest,
  cancelBooking
);

module.exports = router;
