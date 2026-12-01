const Theatre = require("../models/Theatre");
const asyncHandler = require("../utils/asyncHandler");

const getTheatres = asyncHandler(async (req, res) => {
  const { city } = req.query;
  const query = {};
  if (city && city !== "All") {
    query.city = city;
  }

  const theatres = await Theatre.find(query).sort({ city: 1, name: 1 }).lean();
  return res.status(200).json({ theatres });
});

module.exports = { getTheatres };
