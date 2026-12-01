const mongoose = require("mongoose");

const SUPPORTED_CITIES = ["Delhi-NCR", "Mumbai", "Bengaluru"];

const theatreSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Theatre name is required"],
      trim: true,
      maxlength: [140, "Theatre name cannot exceed 140 characters"],
    },
    address: {
      type: String,
      required: [true, "Address is required"],
      trim: true,
      maxlength: [300, "Address cannot exceed 300 characters"],
    },
    city: {
      type: String,
      required: [true, "City is required"],
      enum: {
        values: SUPPORTED_CITIES,
        message: "City must be one of Delhi-NCR, Mumbai, or Bengaluru",
      },
      index: true,
    },
    facilities: {
      type: [String],
      default: ["Dolby Atmos", "Recliner Seats", "F&B Counter"],
    },
  },
  {
    timestamps: true,
  }
);

theatreSchema.index({ name: 1, city: 1 }, { unique: true });

module.exports = mongoose.model("Theatre", theatreSchema);
module.exports.SUPPORTED_CITIES = SUPPORTED_CITIES;
