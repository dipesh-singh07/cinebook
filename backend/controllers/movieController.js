const Movie = require("../models/Movie");
const Show = require("../models/Show");
const Theatre = require("../models/Theatre");
const { buildUpcomingCondition } = require("../services/showService");
const asyncHandler = require("../utils/asyncHandler");
const { asPlainString, escapeRegex } = require("../utils/sanitize");

const getMovies = asyncHandler(async (req, res) => {
  const search = asPlainString(req.query.search);
  const genre = asPlainString(req.query.genre);
  const language = asPlainString(req.query.language);
  const format = asPlainString(req.query.format);
  const city = asPlainString(req.query.city);
  const featured = asPlainString(req.query.featured);
  const page = req.query.page || 1;
  const limit = req.query.limit || 24;

  const query = {};

  if (search) {
    const safePattern = new RegExp(escapeRegex(search), "i");
    query.$or = [
      { title: safePattern },
      { description: safePattern },
      { genre: safePattern },
      { "cast.name": safePattern },
    ];
  }

  if (genre && genre !== "All") {
    query.genre = genre;
  }

  if (language && language !== "All") {
    query.language = language;
  }

  if (format && format !== "All") {
    query.formats = format;
  }

  if (featured === "true") {
    query.featured = true;
  }

  if (city && city !== "All") {
    const cityTheatres = await Theatre.find({ city }).select("_id").lean();
    const theatreIds = cityTheatres.map((t) => t._id);
    if (theatreIds.length === 0) {
      return res.status(200).json({
        movies: [],
        pagination: { page: 1, limit: 24, total: 0, pages: 0 },
        facets: { genres: [], languages: [], formats: [] },
      });
    }
    const activeMovieIds = await Show.distinct("movie", {
      theatre: { $in: theatreIds },
      ...buildUpcomingCondition(new Date()),
    });
    if (activeMovieIds.length === 0) {
      return res.status(200).json({
        movies: [],
        pagination: { page: 1, limit: 24, total: 0, pages: 0 },
        facets: { genres: [], languages: [], formats: [] },
      });
    }
    query._id = { $in: activeMovieIds };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 24));
  const skip = (pageNum - 1) * limitNum;

  const [movies, total, facetRows] = await Promise.all([
    Movie.find(query)
      .sort({ featured: -1, rating: -1, releaseDate: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Movie.countDocuments(query),
    Movie.aggregate([
      {
        $project: {
          genre: 1,
          language: 1,
          formats: 1,
        },
      },
      {
        $group: {
          _id: null,
          genres: { $addToSet: "$genre" },
          languages: { $addToSet: "$language" },
          formats: { $addToSet: "$formats" },
        },
      },
    ]),
  ]);

  const rawFacets = facetRows[0] || {};
  const flattenUnique = (nested) =>
    [...new Set((nested || []).flat().filter(Boolean))].sort();

  return res.status(200).json({
    movies,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
    facets: {
      genres: flattenUnique(rawFacets.genres),
      languages: flattenUnique(rawFacets.languages),
      formats: flattenUnique(rawFacets.formats),
    },
  });
});

const getMovieById = asyncHandler(async (req, res) => {
  const movie = await Movie.findById(req.params.id).lean();
  if (!movie) {
    return res.status(404).json({ message: "Movie not found." });
  }
  return res.status(200).json({ movie });
});

module.exports = { getMovies, getMovieById };
