const express = require("express");
const { param } = require("express-validator");
const { getShows, getShowById } = require("../controllers/showController");
const { validateRequest } = require("../middleware/validateMiddleware");

const router = express.Router();

router.get("/", getShows);
router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid show ID")],
  validateRequest,
  getShowById
);

module.exports = router;
