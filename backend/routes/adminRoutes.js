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
} = require("../controllers/adminController");
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");
const { validateRequest } = require("../middleware/validateMiddleware");
const { SUPPORTED_CITIES } = require("../models/Theatre");

const router = express.Router();

router.use(protect, admin);

router.get("/stats", getAdminStats);

// Movies
router.post(
  "/movies",
  [
    body("title").trim().notEmpty().withMessage("Title is required"),
    body("description").trim().notEmpty().withMessage("Description is required"),
    body("poster").trim().isURL().withMessage("Valid poster URL is required"),
    body("backdrop").trim().isURL().withMessage("Valid backdrop URL is required"),
    body("duration")
      .isInt({ min: 30, max: 420 })
      .withMessage("Duration must be between 30 and 420 minutes"),
    body("releaseDate").isISO8601().withMessage("Valid release date is required"),
  ],
  validateRequest,
  createMovie
);

router.put(
  "/movies/:id",
  [param("id").isMongoId().withMessage("Invalid movie ID")],
  validateRequest,
  updateMovie
);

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
    body("name").trim().notEmpty().withMessage("Theatre name is required"),
    body("address").trim().notEmpty().withMessage("Address is required"),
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
  ],
  validateRequest,
  createShow
);

router.put(
  "/shows/:id",
  [param("id").isMongoId().withMessage("Invalid show ID")],
  validateRequest,
  updateShow
);

router.delete(
  "/shows/:id",
  [param("id").isMongoId().withMessage("Invalid show ID")],
  validateRequest,
  deleteShow
);

module.exports = router;
