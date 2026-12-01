const express = require("express");
const { body, param } = require("express-validator");
const {
  createBooking,
  getMyBookings,
  getBookingById,
} = require("../controllers/bookingController");
const { protect } = require("../middleware/authMiddleware");
const { validateRequest } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.post(
  "/",
  [
    body("showId").isMongoId().withMessage("Valid showId is required"),
    body("seats")
      .isArray({ min: 1, max: 10 })
      .withMessage("Select between 1 and 10 seats"),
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

module.exports = router;
