const mongoose = require("mongoose");

const bookedSeatSchema = new mongoose.Schema(
  {
    seatNumber: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["Recliner", "Prime", "Classic"],
      required: true,
    },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const priceBreakdownSchema = new mongoose.Schema(
  {
    subtotal: { type: Number, required: true, min: 0 },
    convenienceFee: { type: Number, required: true, min: 0 },
    gst: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
      index: true,
    },
    show: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Show",
      required: [true, "Show is required"],
      index: true,
    },
    selectedSeats: {
      type: [bookedSeatSchema],
      required: [true, "Selected seats are required"],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one seat must be selected",
      },
    },
    priceBreakdown: {
      type: priceBreakdownSchema,
      required: false,
    },
    totalAmount: {
      type: Number,
      required: [true, "Total amount is required"],
      min: [1, "Total amount must be positive"],
    },
    paymentMethod: {
      type: String,
      enum: ["UPI", "Card", "NetBanking", "Instant"],
      default: "UPI",
    },
    paymentStatus: {
      type: String,
      enum: ["paid", "refunded"],
      default: "paid",
    },
    bookingStatus: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed",
    },
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ bookingStatus: 1, createdAt: -1 });

module.exports = mongoose.model("Booking", bookingSchema);
