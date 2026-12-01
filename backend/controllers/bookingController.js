const crypto = require("crypto");
const mongoose = require("mongoose");
const Show = require("../models/Show");
const Booking = require("../models/Booking");
const asyncHandler = require("../utils/asyncHandler");

const generateBookingReference = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `CB-${y}${m}${d}-${rand}`;
};

/**
 * Creates a booking inside a MongoDB transaction using atomic conditional seat updates.
 * Never trusts client-submitted prices or availability; returns HTTP 409 on seat conflict.
 */
const createBooking = asyncHandler(async (req, res) => {
  const { showId, seats } = req.body;

  const uniqueSeatNumbers = [
    ...new Set(
      (Array.isArray(seats) ? seats : [])
        .map((s) => (typeof s === "string" ? s : s?.seatNumber))
        .filter(Boolean)
        .map((s) => s.trim().toUpperCase())
    ),
  ];

  if (uniqueSeatNumbers.length === 0) {
    return res.status(400).json({ message: "Please select at least one seat." });
  }

  if (uniqueSeatNumbers.length > 10) {
    return res.status(400).json({ message: "Maximum 10 seats can be booked per transaction." });
  }

  const session = await mongoose.startSession();
  let createdBookingId = null;

  try {
    session.startTransaction();

    const show = await Show.findById(showId).session(session);
    if (!show) {
      await session.abortTransaction();
      return res.status(404).json({ message: "Show not found." });
    }

    const seatMap = new Map(show.seats.map((s) => [s.seatNumber, s]));
    const invalidSeats = uniqueSeatNumbers.filter((sn) => !seatMap.has(sn));
    if (invalidSeats.length > 0) {
      await session.abortTransaction();
      return res.status(400).json({
        message: `Invalid seat number(s): ${invalidSeats.join(", ")}`,
      });
    }

    const alreadyBookedInRead = uniqueSeatNumbers.filter(
      (sn) => seatMap.get(sn).status !== "available"
    );
    if (alreadyBookedInRead.length > 0) {
      await session.abortTransaction();
      return res.status(409).json({
        message: `Seat(s) ${alreadyBookedInRead.join(", ")} are already booked. Please choose other seats.`,
        code: "SEAT_CONFLICT",
        unavailableSeats: alreadyBookedInRead,
      });
    }

    // Atomic conditional update: succeeds only if ALL requested seats are still "available"
    const updatedShow = await Show.findOneAndUpdate(
      {
        _id: showId,
        $and: uniqueSeatNumbers.map((sn) => ({
          seats: { $elemMatch: { seatNumber: sn, status: "available" } },
        })),
      },
      {
        $set: { "seats.$[elem].status": "booked" },
      },
      {
        arrayFilters: [{ "elem.seatNumber": { $in: uniqueSeatNumbers } }],
        new: true,
        session,
      }
    );

    if (!updatedShow) {
      await session.abortTransaction();
      const freshShow = await Show.findById(showId).select("seats").lean();
      const unavailableSeats = uniqueSeatNumbers.filter((sn) => {
        const seat = freshShow?.seats?.find((s) => s.seatNumber === sn);
        return !seat || seat.status !== "available";
      });
      return res.status(409).json({
        message:
          unavailableSeats.length > 0
            ? `Seat(s) ${unavailableSeats.join(", ")} were just booked by another customer.`
            : "Selected seats are no longer available.",
        code: "SEAT_CONFLICT",
        unavailableSeats,
      });
    }

    // Authoritative server-side pricing calculation
    const authoritativeSeats = uniqueSeatNumbers.map((sn) => {
      const seatDoc = seatMap.get(sn);
      return {
        seatNumber: seatDoc.seatNumber,
        category: seatDoc.category,
        price: seatDoc.price,
      };
    });

    const totalAmount = authoritativeSeats.reduce((sum, s) => sum + s.price, 0);

    const [booking] = await Booking.create(
      [
        {
          user: req.user._id,
          show: show._id,
          selectedSeats: authoritativeSeats,
          totalAmount,
          bookingStatus: "confirmed",
          bookingReference: generateBookingReference(),
        },
      ],
      { session }
    );

    await session.commitTransaction();
    createdBookingId = booking._id;
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    const isWriteConflict =
      error?.code === 112 ||
      error?.errorLabelSet?.has("TransientTransactionError") ||
      (typeof error?.hasErrorLabel === "function" &&
        error.hasErrorLabel("TransientTransactionError"));

    if (isWriteConflict) {
      const freshShow = await Show.findById(showId).select("seats").lean();
      const unavailableSeats = uniqueSeatNumbers.filter((sn) => {
        const seat = freshShow?.seats?.find((s) => s.seatNumber === sn);
        return !seat || seat.status !== "available";
      });
      return res.status(409).json({
        message: "Concurrent booking conflict detected. Please select different seats.",
        code: "SEAT_CONFLICT",
        unavailableSeats,
      });
    }

    throw error;
  } finally {
    await session.endSession();
  }

  const populatedBooking = await Booking.findById(createdBookingId)
    .populate({
      path: "show",
      select: "date startTime format language screenName movie theatre",
      populate: [
        { path: "movie", select: "title poster backdrop duration certificate" },
        { path: "theatre", select: "name address city" },
      ],
    })
    .populate("user", "name email")
    .lean();

  return res.status(201).json({
    message: "Booking confirmed!",
    booking: populatedBooking,
  });
});

const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate({
      path: "show",
      select: "date startTime format language screenName movie theatre",
      populate: [
        { path: "movie", select: "title poster backdrop duration certificate" },
        { path: "theatre", select: "name address city" },
      ],
    })
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json({ bookings });
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate({
      path: "show",
      select: "date startTime format language screenName movie theatre",
      populate: [
        { path: "movie", select: "title poster backdrop duration certificate" },
        { path: "theatre", select: "name address city" },
      ],
    })
    .populate("user", "name email role")
    .lean();

  if (!booking) {
    return res.status(404).json({ message: "Booking not found." });
  }

  const isOwner = booking.user?._id?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === "admin";

  if (!isOwner && !isAdmin) {
    return res.status(403).json({
      message: "Access denied. You are not authorized to view this booking.",
    });
  }

  return res.status(200).json({ booking });
});

module.exports = { createBooking, getMyBookings, getBookingById };
