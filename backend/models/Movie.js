const mongoose = require("mongoose");

const castMemberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    avatar: { type: String, default: "" },
  },
  { _id: false }
);

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Movie title is required"],
      trim: true,
      unique: true,
      maxlength: [160, "Title cannot exceed 160 characters"],
    },
    description: {
      type: String,
      required: [true, "Synopsis is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    poster: {
      type: String,
      required: [true, "Poster URL is required"],
      trim: true,
    },
    backdrop: {
      type: String,
      required: [true, "Backdrop URL is required"],
      trim: true,
    },
    genre: {
      type: [String],
      required: [true, "At least one genre is required"],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one genre must be provided",
      },
    },
    language: {
      type: [String],
      required: [true, "At least one language is required"],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one language must be provided",
      },
    },
    formats: {
      type: [String],
      default: ["2D"],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one format must be provided",
      },
    },
    duration: {
      type: Number,
      required: [true, "Duration in minutes is required"],
      min: [30, "Duration must be at least 30 minutes"],
      max: [420, "Duration cannot exceed 420 minutes"],
    },
    releaseDate: {
      type: Date,
      required: [true, "Release date is required"],
    },
    rating: {
      type: Number,
      required: true,
      min: [0, "Rating cannot be below 0"],
      max: [10, "Rating cannot exceed 10"],
      default: 8.0,
    },
    certificate: {
      type: String,
      enum: ["U", "UA", "A", "S"],
      default: "UA",
    },
    cast: {
      type: [castMemberSchema],
      default: [],
    },
    featured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

movieSchema.index(
  { title: "text", description: "text", genre: "text" },
  { language_override: "textLanguage" }
);
movieSchema.index({ genre: 1 });
movieSchema.index({ language: 1 });
movieSchema.index({ formats: 1 });
movieSchema.index({ featured: 1, rating: -1 });

module.exports = mongoose.model("Movie", movieSchema);
