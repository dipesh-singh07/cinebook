const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema(
  {
    seatNumber: { type: String, required: true, trim: true },
    row: { type: String, required: true, trim: true },
    number: { type: Number, required: true, min: 1 },
    category: {
      type: String,
      enum: ["Recliner", "Prime", "Classic"],
      required: true,
    },
    price: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["available", "held", "booked"],
      default: "available",
    },
    heldBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    holdExpiresAt: {
      type: Date,
      default: null,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },
  },
  { _id: false }
);

const seatCategoryConfigSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      enum: ["Recliner", "Prime", "Classic"],
      required: true,
    },
    price: { type: Number, required: true, min: 1 },
    rows: { type: [String], required: true },
    seatsPerRow: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const showSchema = new mongoose.Schema(
  {
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Movie",
      required: [true, "Movie is required"],
      index: true,
    },
    theatre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Theatre",
      required: [true, "Theatre is required"],
      index: true,
    },
    date: {
      type: String,
      required: [true, "Show date (YYYY-MM-DD) is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be formatted as YYYY-MM-DD"],
      index: true,
    },
    startTime: {
      type: String,
      required: [true, "Start time (HH:mm) is required"],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, "Start time must be HH:mm (24h)"],
    },
    format: {
      type: String,
      default: "2D",
      trim: true,
    },
    language: {
      type: String,
      default: "English",
      trim: true,
    },
    screenName: {
      type: String,
      default: "Audi 1",
      trim: true,
    },
    seatConfiguration: {
      rows: { type: [String], default: [] },
      totalSeats: { type: Number, default: 0 },
    },
    seatCategories: {
      type: [seatCategoryConfigSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one seat category is required",
      },
    },
    pricing: {
      Recliner: { type: Number, required: true, min: 1 },
      Prime: { type: Number, required: true, min: 1 },
      Classic: { type: Number, required: true, min: 1 },
    },
    seats: {
      type: [seatSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Show must have at least one seat in inventory",
      },
    },
  },
  {
    timestamps: true,
  }
);

showSchema.index({ movie: 1, date: 1, theatre: 1 });
showSchema.index({ date: 1, startTime: 1 });
showSchema.index({ theatre: 1, date: 1, startTime: 1, screenName: 1 }, { unique: true });

module.exports = mongoose.model("Show", showSchema);
