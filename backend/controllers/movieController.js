const Movie = require("../models/Movie");
const asyncHandler = require("../utils/asyncHandler");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getMovies = asyncHandler(async (req, res) => {
  const {
    search = "",
    genre = "",
    language = "",
    format = "",
    featured,
    page = 1,
    limit = 24,
  } = req.query;

  const query = {};

  if (search && search.trim()) {
    const safePattern = new RegExp(escapeRegex(search.trim()), "i");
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

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 24));
  const skip = (pageNum - 1) * limitNum;

  const [movies, total, genres, languages, formats] = await Promise.all([
    Movie.find(query)
      .sort({ featured: -1, rating: -1, releaseDate: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Movie.countDocuments(query),
    Movie.distinct("genre"),
    Movie.distinct("language"),
    Movie.distinct("formats"),
  ]);

  return res.status(200).json({
    movies,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
    facets: {
      genres: genres.sort(),
      languages: languages.sort(),
      formats: formats.sort(),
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
