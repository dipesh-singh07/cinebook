const express = require("express");
const { body, param } = require("express-validator");
const {
  getAdminStats,
  createMovie,
  updateMovie,
  deleteMovie,
  createTheatre,
  updateTheatre,
  deleteTheatre,
  createShow,
  updateShow,
  deleteShow,
  getAdminBookings,
  verifyTicketReference,
} = require("../controllers/adminController");
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");
const { validateRequest } = require("../middleware/validateMiddleware");
const { SUPPORTED_CITIES } = require("../models/Theatre");

const router = express.Router();

router.use(protect, admin);

router.get("/stats", getAdminStats);

// Movies
const movieCreateValidators = [
  body("title").trim().isLength({ min: 1, max: 160 }).withMessage("Title is required (max 160 chars)"),
  body("description")
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage("Description is required (max 2000 chars)"),
  body("poster").trim().isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage("Valid poster URL is required"),
  body("backdrop").trim().isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage("Valid backdrop URL is required"),
  body("genre").notEmpty().withMessage("At least one genre is required"),
  body("language").notEmpty().withMessage("At least one language is required"),
  body("duration")
    .isInt({ min: 30, max: 420 })
    .withMessage("Duration must be between 30 and 420 minutes"),
  body("releaseDate").isISO8601().withMessage("Valid release date is required"),
  body("rating").optional().isFloat({ min: 0, max: 10 }).withMessage("Rating must be between 0 and 10"),
  body("certificate").optional().isIn(["U", "UA", "A", "S"]).withMessage("Certificate must be U, UA, A, or S"),
  body("featured").optional().isBoolean().withMessage("Featured must be a boolean"),
];

const movieUpdateValidators = [
  param("id").isMongoId().withMessage("Invalid movie ID"),
  body("title").optional().trim().isLength({ min: 1, max: 160 }).withMessage("Title cannot be empty"),
  body("description").optional().trim().isLength({ min: 1, max: 2000 }).withMessage("Description cannot be empty"),
  body("poster").optional().trim().isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage("Valid poster URL is required"),
  body("backdrop").optional().trim().isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage("Valid backdrop URL is required"),
  body("duration").optional().isInt({ min: 30, max: 420 }).withMessage("Duration must be between 30 and 420 minutes"),
  body("releaseDate").optional().isISO8601().withMessage("Valid release date is required"),
  body("rating").optional().isFloat({ min: 0, max: 10 }).withMessage("Rating must be between 0 and 10"),
  body("certificate").optional().isIn(["U", "UA", "A", "S"]).withMessage("Certificate must be U, UA, A, or S"),
  body("featured").optional().isBoolean().withMessage("Featured must be a boolean"),
];

router.post("/movies", movieCreateValidators, validateRequest, createMovie);
router.put("/movies/:id", movieUpdateValidators, validateRequest, updateMovie);
router.delete(
  "/movies/:id",
  [param("id").isMongoId().withMessage("Invalid movie ID")],
  validateRequest,
  deleteMovie
);

// Theatres
router.post(
  "/theatres",
  [
    body("name").trim().isLength({ min: 1, max: 140 }).withMessage("Theatre name is required"),
    body("address").trim().isLength({ min: 1, max: 300 }).withMessage("Address is required"),
    body("city")
      .isIn(SUPPORTED_CITIES)
      .withMessage(`City must be one of: ${SUPPORTED_CITIES.join(", ")}`),
  ],
  validateRequest,
  createTheatre
);

router.put(
  "/theatres/:id",
  [
    param("id").isMongoId().withMessage("Invalid theatre ID"),
    body("name").optional().trim().isLength({ min: 1, max: 140 }).withMessage("Theatre name cannot be empty"),
    body("address").optional().trim().isLength({ min: 1, max: 300 }).withMessage("Address cannot be empty"),
    body("city")
      .optional()
      .isIn(SUPPORTED_CITIES)
      .withMessage(`City must be one of: ${SUPPORTED_CITIES.join(", ")}`),
  ],
  validateRequest,
  updateTheatre
);

router.delete(
  "/theatres/:id",
  [param("id").isMongoId().withMessage("Invalid theatre ID")],
  validateRequest,
  deleteTheatre
);

// Shows
const pricingValidators = [
  body("pricing.Recliner").optional().isFloat({ min: 1 }).withMessage("Recliner price must be positive"),
  body("pricing.Prime").optional().isFloat({ min: 1 }).withMessage("Prime price must be positive"),
  body("pricing.Classic").optional().isFloat({ min: 1 }).withMessage("Classic price must be positive"),
];

router.post(
  "/shows",
  [
    body("movie").isMongoId().withMessage("Valid movie ID is required"),
    body("theatre").isMongoId().withMessage("Valid theatre ID is required"),
    body("date")
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage("Date must be YYYY-MM-DD"),
    body("startTime")
      .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
      .withMessage("Start time must be HH:mm"),
    ...pricingValidators,
  ],
  validateRequest,
  createShow
);

router.put(
  "/shows/:id",
  [
    param("id").isMongoId().withMessage("Invalid show ID"),
    body("movie").optional().isMongoId().withMessage("Valid movie ID is required"),
    body("theatre").optional().isMongoId().withMessage("Valid theatre ID is required"),
    body("date")
      .optional()
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage("Date must be YYYY-MM-DD"),
    body("startTime")
      .optional()
      .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
      .withMessage("Start time must be HH:mm"),
    ...pricingValidators,
  ],
  validateRequest,
  updateShow
);

router.delete(
  "/shows/:id",
  [param("id").isMongoId().withMessage("Invalid show ID")],
  validateRequest,
  deleteShow
);

// Bookings & Ticket Verification
router.get("/bookings", getAdminBookings);
router.get("/bookings/verify/:reference", verifyTicketReference);

module.exports = router;
