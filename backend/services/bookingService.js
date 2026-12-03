const crypto = require("crypto");
const mongoose = require("mongoose");
const Show = require("../models/Show");
const Booking = require("../models/Booking");
const AppError = require("../utils/AppError");
const { asPlainString, isShowStartedOrPast } = require("../utils/sanitize");

const HOLD_DURATION_MS = 5 * 60 * 1000; // 5-minute checkout seat hold
const MAX_SEATS_PER_BOOKING = 10;
const CONVENIENCE_FEE_PER_SEAT = 25;
const GST_RATE = 0.18;
const VALID_PAYMENT_METHODS = ["UPI", "Card", "NetBanking", "Instant"];

const generateBookingReference = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `CB-${y}${m}${d}-${rand}`;
};

const normalizeSeatNumbers = (seats) => {
  const uniqueSeatNumbers = [
    ...new Set(
      (Array.isArray(seats) ? seats : [])
        .map((s) => (typeof s === "string" ? s : s?.seatNumber))
        .filter((s) => typeof s === "string" && s.trim().length > 0)
        .map((s) => s.trim().toUpperCase())
    ),
  ];

  if (uniqueSeatNumbers.length === 0) {
    throw new AppError("Please select at least one seat.", 400);
  }
  if (uniqueSeatNumbers.length > MAX_SEATS_PER_BOOKING) {
    throw new AppError(`Maximum ${MAX_SEATS_PER_BOOKING} seats can be booked per transaction.`, 400);
  }
  return uniqueSeatNumbers;
};

const calculatePriceBreakdown = (authoritativeSeats) => {
  const subtotal = authoritativeSeats.reduce((sum, s) => sum + s.price, 0);
  const convenienceFee = authoritativeSeats.length * CONVENIENCE_FEE_PER_SEAT;
  const gst = Math.round(convenienceFee * GST_RATE);
  const totalAmount = subtotal + convenienceFee + gst;
  return {
    priceBreakdown: { subtotal, convenienceFee, gst },
    totalAmount,
  };
};

const isWriteConflictError = (error) =>
  error?.code === 112 ||
  error?.errorLabelSet?.has("TransientTransactionError") ||
  (typeof error?.hasErrorLabel === "function" &&
    error.hasErrorLabel("TransientTransactionError"));

const buildConflictDetails = async (showId, seatNumbers, userId) => {
  const freshShow = await Show.findById(showId).select("seats").lean();
  const now = new Date();
  const userIdStr = userId?.toString();

  const unavailableSeats = seatNumbers.filter((sn) => {
    const seat = freshShow?.seats?.find((s) => s.seatNumber === sn);
    if (!seat) return true;
    if (seat.status === "available") return false;
    if (seat.status === "held") {
      const expired = seat.holdExpiresAt && new Date(seat.holdExpiresAt) <= now;
      const ownedByUser = seat.heldBy && seat.heldBy.toString() === userIdStr;
      return !expired && !ownedByUser;
    }
    return true;
  });

  return unavailableSeats;
};

const isSeatClaimableByUser = (seat, userId, now = new Date()) => {
  if (seat.status === "available") return true;
  if (seat.status === "held") {
    if (!seat.holdExpiresAt || new Date(seat.holdExpiresAt) <= now) {
      return true;
    }
    if (seat.heldBy && seat.heldBy.toString() === userId.toString()) {
      return true;
    }
  }
  return false;
};

/**
 * Atomically places a 5-minute temporary hold on requested seats for checkout.
 * Releases any prior active holds held by the same user on this show first.
 */
const holdSeats = async ({ userId, showId, seats }) => {
  const uniqueSeatNumbers = normalizeSeatNumbers(seats);
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const holdExpiresAt = new Date(now.getTime() + HOLD_DURATION_MS);

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const show = await Show.findById(showId).session(session);
    if (!show) {
      throw new AppError("Show not found.", 404);
    }

    if (isShowStartedOrPast(show, now)) {
      throw new AppError("This show has already started or passed.", 400, {
        code: "SHOW_EXPIRED",
      });
    }

    const seatMap = new Map(show.seats.map((s) => [s.seatNumber, s]));
    const invalidSeats = uniqueSeatNumbers.filter((sn) => !seatMap.has(sn));
    if (invalidSeats.length > 0) {
      throw new AppError(`Invalid seat number(s): ${invalidSeats.join(", ")}`, 400);
    }

    const blockedInRead = uniqueSeatNumbers.filter(
      (sn) => !isSeatClaimableByUser(seatMap.get(sn), userObjectId, now)
    );
    if (blockedInRead.length > 0) {
      throw new AppError(
        `Seat(s) ${blockedInRead.join(", ")} are unavailable or held by another customer.`,
        409,
        { code: "SEAT_CONFLICT", details: { unavailableSeats: blockedInRead } }
      );
    }

    // Release any previous held seats by this user on this show so changing selection doesn't orphan locks
    await Show.updateOne(
      { _id: showId },
      {
        $set: {
          "seats.$[prev].status": "available",
          "seats.$[prev].heldBy": null,
          "seats.$[prev].holdExpiresAt": null,
        },
      },
      {
        arrayFilters: [{ "prev.status": "held", "prev.heldBy": userObjectId }],
        session,
      }
    );

    const updatedShow = await Show.findOneAndUpdate(
      {
        _id: showId,
        $and: uniqueSeatNumbers.map((sn) => ({
          seats: {
            $elemMatch: {
              seatNumber: sn,
              $or: [
                { status: "available" },
                { status: "held", holdExpiresAt: { $lte: now } },
                { status: "held", heldBy: userObjectId },
              ],
            },
          },
        })),
      },
      {
        $set: {
          "seats.$[elem].status": "held",
          "seats.$[elem].heldBy": userObjectId,
          "seats.$[elem].holdExpiresAt": holdExpiresAt,
        },
      },
      {
        arrayFilters: [{ "elem.seatNumber": { $in: uniqueSeatNumbers } }],
        returnDocument: "after",
        session,
      }
    );

    if (!updatedShow) {
      await session.abortTransaction();
      const unavailableSeats = await buildConflictDetails(showId, uniqueSeatNumbers, userObjectId);
      throw new AppError(
        unavailableSeats.length > 0
          ? `Seat(s) ${unavailableSeats.join(", ")} were just claimed by another customer.`
          : "Selected seats are no longer available.",
        409,
        { code: "SEAT_CONFLICT", details: { unavailableSeats } }
      );
    }

    const authoritativeSeats = uniqueSeatNumbers.map((sn) => {
      const seatDoc = seatMap.get(sn);
      return {
        seatNumber: seatDoc.seatNumber,
        category: seatDoc.category,
        price: seatDoc.price,
      };
    });

    const { priceBreakdown, totalAmount } = calculatePriceBreakdown(authoritativeSeats);
    await session.commitTransaction();

    return {
      showId,
      seats: authoritativeSeats,
      priceBreakdown,
      totalAmount,
      holdExpiresAt,
      holdDurationSeconds: HOLD_DURATION_MS / 1000,
    };
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    if (isWriteConflictError(error)) {
      const unavailableSeats = await buildConflictDetails(showId, uniqueSeatNumbers, userObjectId);
      throw new AppError(
        "Concurrent seat selection conflict detected. Please try again.",
        409,
        { code: "SEAT_CONFLICT", details: { unavailableSeats } }
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

/**
 * Releases any active seat holds owned by userId on a given show.
 */
const releaseUserHold = async ({ userId, showId }) => {
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const result = await Show.updateOne(
    { _id: showId },
    {
      $set: {
        "seats.$[elem].status": "available",
        "seats.$[elem].heldBy": null,
        "seats.$[elem].holdExpiresAt": null,
      },
    },
    {
      arrayFilters: [{ "elem.status": "held", "elem.heldBy": userObjectId }],
    }
  );
  return { released: result.modifiedCount > 0 };
};

/**
 * Confirms a booking inside a MongoDB ACID transaction using atomic conditional updates.
 * Accepts seats that are available, have expired holds, or are actively held by the current user.
 */
const createBooking = async ({ userId, showId, seats, paymentMethod = "UPI" }) => {
  const uniqueSeatNumbers = normalizeSeatNumbers(seats);
  const normalizedMethod = VALID_PAYMENT_METHODS.includes(paymentMethod)
    ? paymentMethod
    : "UPI";
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const now = new Date();

  const session = await mongoose.startSession();
  let createdBookingId = null;

  try {
    session.startTransaction();

    const show = await Show.findById(showId).session(session);
    if (!show) {
      throw new AppError("Show not found.", 404);
    }

    if (isShowStartedOrPast(show, now)) {
      throw new AppError("This show has already started or passed.", 400, {
        code: "SHOW_EXPIRED",
      });
    }

    const seatMap = new Map(show.seats.map((s) => [s.seatNumber, s]));
    const invalidSeats = uniqueSeatNumbers.filter((sn) => !seatMap.has(sn));
    if (invalidSeats.length > 0) {
      throw new AppError(`Invalid seat number(s): ${invalidSeats.join(", ")}`, 400);
    }

    const blockedInRead = uniqueSeatNumbers.filter(
      (sn) => !isSeatClaimableByUser(seatMap.get(sn), userObjectId, now)
    );
    if (blockedInRead.length > 0) {
      throw new AppError(
        `Seat(s) ${blockedInRead.join(", ")} are already booked or held by another customer.`,
        409,
        { code: "SEAT_CONFLICT", details: { unavailableSeats: blockedInRead } }
      );
    }

    const bookingObjectId = new mongoose.Types.ObjectId();

    // Atomic conditional update: succeeds only if ALL requested seats are claimable by this user
    const updatedShow = await Show.findOneAndUpdate(
      {
        _id: showId,
        $and: uniqueSeatNumbers.map((sn) => ({
          seats: {
            $elemMatch: {
              seatNumber: sn,
              $or: [
                { status: "available" },
                { status: "held", holdExpiresAt: { $lte: now } },
                { status: "held", heldBy: userObjectId, holdExpiresAt: { $gt: now } },
              ],
            },
          },
        })),
      },
      {
        $set: {
          "seats.$[elem].status": "booked",
          "seats.$[elem].heldBy": null,
          "seats.$[elem].holdExpiresAt": null,
          "seats.$[elem].bookingId": bookingObjectId,
        },
      },
      {
        arrayFilters: [{ "elem.seatNumber": { $in: uniqueSeatNumbers } }],
        returnDocument: "after",
        session,
      }
    );

    if (!updatedShow) {
      await session.abortTransaction();
      const unavailableSeats = await buildConflictDetails(showId, uniqueSeatNumbers, userObjectId);
      throw new AppError(
        unavailableSeats.length > 0
          ? `Seat(s) ${unavailableSeats.join(", ")} were just booked by another customer.`
          : "Selected seats are no longer available.",
        409,
        { code: "SEAT_CONFLICT", details: { unavailableSeats } }
      );
    }

    const authoritativeSeats = uniqueSeatNumbers.map((sn) => {
      const seatDoc = seatMap.get(sn);
      return {
        seatNumber: seatDoc.seatNumber,
        category: seatDoc.category,
        price: seatDoc.price,
      };
    });

    const { priceBreakdown, totalAmount } = calculatePriceBreakdown(authoritativeSeats);

    const [booking] = await Booking.create(
      [
        {
          _id: bookingObjectId,
          user: userObjectId,
          show: show._id,
          selectedSeats: authoritativeSeats,
          priceBreakdown,
          totalAmount,
          paymentMethod: normalizedMethod,
          paymentStatus: "paid",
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
    if (isWriteConflictError(error)) {
      const unavailableSeats = await buildConflictDetails(showId, uniqueSeatNumbers, userObjectId);
      throw new AppError(
        "Concurrent booking conflict detected. Please select different seats.",
        409,
        { code: "SEAT_CONFLICT", details: { unavailableSeats } }
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }

  return Booking.findById(createdBookingId)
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
};

/**
 * Cancels a confirmed booking inside a MongoDB transaction and atomically releases
 * all reserved seats back to "available".
 */
const cancelBooking = async ({ bookingId, userId, isAdmin = false, reason = "" }) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const booking = await Booking.findById(bookingId).session(session);
    if (!booking) {
      throw new AppError("Booking not found.", 404);
    }

    const isOwner = booking.user.toString() === userId.toString();
    if (!isOwner && !isAdmin) {
      throw new AppError("Access denied. You are not authorized to cancel this booking.", 403);
    }

    if (booking.bookingStatus === "cancelled") {
      throw new AppError("This booking has already been cancelled.", 409, {
        code: "ALREADY_CANCELLED",
      });
    }

    const show = await Show.findById(booking.show).session(session);
    if (show && isShowStartedOrPast(show, new Date()) && !isAdmin) {
      throw new AppError("Cannot cancel tickets after the show has started.", 400, {
        code: "CANCELLATION_WINDOW_CLOSED",
      });
    }

    const seatNumbers = booking.selectedSeats.map((s) => s.seatNumber);

    if (show && seatNumbers.length > 0) {
      await Show.updateOne(
        { _id: show._id },
        {
          $set: {
            "seats.$[elem].status": "available",
            "seats.$[elem].heldBy": null,
            "seats.$[elem].holdExpiresAt": null,
            "seats.$[elem].bookingId": null,
          },
        },
        {
          arrayFilters: [{ "elem.seatNumber": { $in: seatNumbers } }],
          session,
        }
      );
    }

    booking.bookingStatus = "cancelled";
    booking.paymentStatus = "refunded";
    booking.cancelledAt = new Date();
    booking.cancellationReason = asPlainString(reason).slice(0, 300);
    await booking.save({ session });

    await session.commitTransaction();
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    await session.endSession();
  }

  return Booking.findById(bookingId)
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
};

const getUserBookings = async ({ userId, status = "" }) => {
  const query = { user: userId };
  const cleanStatus = asPlainString(status);
  if (cleanStatus === "confirmed" || cleanStatus === "cancelled") {
    query.bookingStatus = cleanStatus;
  }

  return Booking.find(query)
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
};

const getBookingDetail = async ({ bookingId, userId, isAdmin = false }) => {
  const booking = await Booking.findById(bookingId)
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
    throw new AppError("Booking not found.", 404);
  }

  const isOwner = booking.user?._id?.toString() === userId.toString();
  if (!isOwner && !isAdmin) {
    throw new AppError("Access denied. You are not authorized to view this booking.", 403);
  }

  return booking;
};

const verifyBookingByReference = async (reference) => {
  const cleanRef = asPlainString(reference).toUpperCase();
  if (!cleanRef) {
    throw new AppError("Booking reference is required.", 400);
  }

  const booking = await Booking.findOne({ bookingReference: cleanRef })
    .populate({
      path: "show",
      select: "date startTime format language screenName movie theatre",
      populate: [
        { path: "movie", select: "title poster duration certificate" },
        { path: "theatre", select: "name address city" },
      ],
    })
    .populate("user", "name email")
    .lean();

  if (!booking) {
    throw new AppError("No booking found for that reference.", 404);
  }
  return booking;
};

module.exports = {
  HOLD_DURATION_MS,
  MAX_SEATS_PER_BOOKING,
  CONVENIENCE_FEE_PER_SEAT,
  GST_RATE,
  calculatePriceBreakdown,
  holdSeats,
  releaseUserHold,
  createBooking,
  cancelBooking,
  getUserBookings,
  getBookingDetail,
  verifyBookingByReference,
};
