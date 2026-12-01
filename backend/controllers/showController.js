const Show = require("../models/Show");
const Theatre = require("../models/Theatre");
const asyncHandler = require("../utils/asyncHandler");

const getShows = asyncHandler(async (req, res) => {
  const { movieId, movie, city, date, format, language } = req.query;
  const targetMovieId = movieId || movie;

  const query = {};
  if (targetMovieId) {
    query.movie = targetMovieId;
  }
  if (date) {
    query.date = date;
  }
  if (format && format !== "All") {
    query.format = format;
  }
  if (language && language !== "All") {
    query.language = language;
  }

  if (city && city !== "All") {
    const cityTheatres = await Theatre.find({ city }).select("_id").lean();
    const theatreIds = cityTheatres.map((t) => t._id);
    if (theatreIds.length === 0) {
      return res.status(200).json({ shows: [] });
    }
    query.theatre = { $in: theatreIds };
  }

  const shows = await Show.find(query)
    .populate("movie", "title poster duration certificate language formats")
    .populate("theatre", "name address city facilities")
    .sort({ date: 1, startTime: 1 })
    .lean();

  const formattedShows = shows.map((show) => {
    const totalSeats = show.seats?.length || 0;
    const availableSeats = show.seats?.filter((s) => s.status === "available").length || 0;
    const { seats, ...showWithoutSeatGrid } = show;
    return {
      ...showWithoutSeatGrid,
      totalSeats,
      availableSeats,
    };
  });

  return res.status(200).json({ shows: formattedShows });
});

const getShowById = asyncHandler(async (req, res) => {
  const show = await Show.findById(req.params.id)
    .populate("movie", "title poster backdrop duration genre language formats certificate rating")
    .populate("theatre", "name address city facilities")
    .lean();

  if (!show) {
    return res.status(404).json({ message: "Show not found." });
  }

  const totalSeats = show.seats?.length || 0;
  const availableSeats = show.seats?.filter((s) => s.status === "available").length || 0;

  return res.status(200).json({
    show: {
      ...show,
      totalSeats,
      availableSeats,
    },
  });
});

module.exports = { getShows, getShowById };
