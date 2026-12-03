const bookingService = require("../services/bookingService");
const asyncHandler = require("../utils/asyncHandler");

const holdSeats = asyncHandler(async (req, res) => {
  const hold = await bookingService.holdSeats({
    userId: req.user._id,
    showId: req.body.showId,
    seats: req.body.seats,
  });

  return res.status(200).json({
    message: "Seats temporarily held for checkout.",
    hold,
  });
});

const releaseHold = asyncHandler(async (req, res) => {
  const result = await bookingService.releaseUserHold({
    userId: req.user._id,
    showId: req.params.showId,
  });

  return res.status(200).json({
    message: result.released ? "Seat hold released." : "No active seat hold to release.",
    ...result,
  });
});

const createBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.createBooking({
    userId: req.user._id,
    showId: req.body.showId,
    seats: req.body.seats,
    paymentMethod: req.body.paymentMethod,
  });

  return res.status(201).json({
    message: "Booking confirmed!",
    booking,
  });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelBooking({
    bookingId: req.params.id,
    userId: req.user._id,
    isAdmin: req.user.role === "admin",
    reason: req.body?.reason,
  });

  return res.status(200).json({
    message: "Booking cancelled and seats released.",
    booking,
  });
});

const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingService.getUserBookings({
    userId: req.user._id,
    status: req.query.status,
  });

  return res.status(200).json({ bookings });
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await bookingService.getBookingDetail({
    bookingId: req.params.id,
    userId: req.user._id,
    isAdmin: req.user.role === "admin",
  });

  return res.status(200).json({ booking });
});

module.exports = {
  holdSeats,
  releaseHold,
  createBooking,
  cancelBooking,
  getMyBookings,
  getBookingById,
};
