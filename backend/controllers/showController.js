const showService = require("../services/showService");
const asyncHandler = require("../utils/asyncHandler");

const getShows = asyncHandler(async (req, res) => {
  const result = await showService.listShows(req.query);
  return res.status(200).json(result);
});

const getShowById = asyncHandler(async (req, res) => {
  const show = await showService.getShowDetail(req.params.id, req.user?._id || null);
  return res.status(200).json({ show });
});

module.exports = { getShows, getShowById };
