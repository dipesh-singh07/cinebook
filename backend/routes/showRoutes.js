const express = require("express");
const { param } = require("express-validator");
const { getShows, getShowById } = require("../controllers/showController");
const { optionalAuth } = require("../middleware/authMiddleware");
const { validateRequest } = require("../middleware/validateMiddleware");

const router = express.Router();

router.get("/", getShows);
router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid show ID")],
  validateRequest,
  optionalAuth,
  getShowById
);

module.exports = router;
