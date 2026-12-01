const express = require("express");
const { param } = require("express-validator");
const { getMovies, getMovieById } = require("../controllers/movieController");
const { validateRequest } = require("../middleware/validateMiddleware");

const router = express.Router();

router.get("/", getMovies);
router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid movie ID")],
  validateRequest,
  getMovieById
);

module.exports = router;
