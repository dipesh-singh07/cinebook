const mongoose = require("mongoose");
const Movie = require("../models/Movie");
const Theatre = require("../models/Theatre");
const Show = require("../models/Show");
const Booking = require("../models/Booking");
const bookingService = require("../services/bookingService");
const { generateShowSeats } = require("../utils/seatGenerator");
const asyncHandler = require("../utils/asyncHandler");
const { asPlainString, escapeRegex } = require("../utils/sanitize");

const normalizeArrayField = (val) => {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    return val
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const normalizeCast = (cast) => {
  if (!Array.isArray(cast)) return [];
  return cast
    .filter((m) => m && typeof m.name === "string" && typeof m.role === "string")
    .map((m) => ({
      name: m.name.trim(),
      role: m.role.trim(),
      avatar: typeof m.avatar === "string" ? m.avatar.trim() : "",
    }))
    .filter((m) => m.name && m.role);
};

const getAdminStats = asyncHandler(async (req, res) => {
  const [moviesCount, theatresCount, showsCount, bookingsCount, revenueAgg] = await Promise.all([
    Movie.countDocuments(),
    Theatre.countDocuments(),
    Show.countDocuments(),
    Booking.countDocuments({ bookingStatus: "confirmed" }),
    Booking.aggregate([
      { $match: { bookingStatus: "confirmed" } },
      { $group: { _id: null, totalRevenue: { $sum: "$totalAmount" } } },
    ]),
  ]);

  return res.status(200).json({
    stats: {
      moviesCount,
      theatresCount,
      showsCount,
      bookingsCount,
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
    },
  });
});

// --- MOVIES CRUD ---
const createMovie = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    poster,
    backdrop,
    genre,
    language,
    formats,
    duration,
    releaseDate,
    rating,
    certificate,
    cast,
    featured,
  } = req.body;

  const parsedGenres = normalizeArrayField(genre);
  const parsedLanguages = normalizeArrayField(language);
  const parsedFormats = normalizeArrayField(formats);

  const movie = await Movie.create({
    title: title.trim(),
    description: description.trim(),
    poster: poster.trim(),
    backdrop: backdrop.trim(),
    genre: parsedGenres,
    language: parsedLanguages,
    formats: parsedFormats.length > 0 ? parsedFormats : ["2D"],
    duration: Number(duration),
    releaseDate: new Date(releaseDate),
    rating: rating !== undefined ? Number(rating) : 8.0,
    certificate: certificate || "UA",
    cast: normalizeCast(cast),
    featured: Boolean(featured),
  });

  return res.status(201).json({ message: "Movie created successfully.", movie });
});

const updateMovie = asyncHandler(async (req, res) => {
  const movie = await Movie.findById(req.params.id);
  if (!movie) {
    return res.status(404).json({ message: "Movie not found." });
  }

  const fields = ["title", "description", "poster", "backdrop", "certificate", "featured"];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      movie[field] =
        typeof req.body[field] === "string" ? req.body[field].trim() : req.body[field];
    }
  }
  if (req.body.genre !== undefined) movie.genre = normalizeArrayField(req.body.genre);
  if (req.body.language !== undefined) movie.language = normalizeArrayField(req.body.language);
  if (req.body.formats !== undefined) movie.formats = normalizeArrayField(req.body.formats);
  if (req.body.duration !== undefined) movie.duration = Number(req.body.duration);
  if (req.body.rating !== undefined) movie.rating = Number(req.body.rating);
  if (req.body.releaseDate !== undefined) movie.releaseDate = new Date(req.body.releaseDate);
  if (req.body.cast !== undefined) movie.cast = normalizeCast(req.body.cast);

  const updatedMovie = await movie.save();
  return res.status(200).json({ message: "Movie updated successfully.", movie: updatedMovie });
});

const deleteMovie = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const movie = await Movie.findById(req.params.id).session(session);
    if (!movie) {
      await session.abortTransaction();
      return res.status(404).json({ message: "Movie not found." });
    }

    const relatedShows = await Show.find({ movie: movie._id }).select("_id").session(session).lean();
    const showIds = relatedShows.map((s) => s._id);

    if (showIds.length > 0) {
      const activeBookings = await Booking.countDocuments({
        show: { $in: showIds },
        bookingStatus: "confirmed",
      }).session(session);

      if (activeBookings > 0) {
        await session.abortTransaction();
        return res.status(409).json({
          message: "Cannot delete movie with active confirmed bookings.",
        });
      }
      await Show.deleteMany({ _id: { $in: showIds } }).session(session);
    }

    await movie.deleteOne({ session });
    await session.commitTransaction();
    return res.status(200).json({ message: "Movie deleted successfully." });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    await session.endSession();
  }
});

// --- THEATRES CRUD ---
const createTheatre = asyncHandler(async (req, res) => {
  const { name, address, city, facilities } = req.body;

  const parsedFacilities = normalizeArrayField(facilities);
  const theatre = await Theatre.create({
    name: name.trim(),
    address: address.trim(),
    city: city.trim(),
    facilities:
      parsedFacilities.length > 0
        ? parsedFacilities
        : ["Dolby Atmos", "Recliner Seats", "F&B Counter"],
  });

  return res.status(201).json({ message: "Theatre created successfully.", theatre });
});

const updateTheatre = asyncHandler(async (req, res) => {
  const theatre = await Theatre.findById(req.params.id);
  if (!theatre) {
    return res.status(404).json({ message: "Theatre not found." });
  }

  if (req.body.name !== undefined) theatre.name = req.body.name.trim();
  if (req.body.address !== undefined) theatre.address = req.body.address.trim();
  if (req.body.city !== undefined) theatre.city = req.body.city.trim();
  if (req.body.facilities !== undefined) {
    theatre.facilities = normalizeArrayField(req.body.facilities);
  }

  const updatedTheatre = await theatre.save();
  return res.status(200).json({
    message: "Theatre updated successfully.",
    theatre: updatedTheatre,
  });
});

const deleteTheatre = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const theatre = await Theatre.findById(req.params.id).session(session);
    if (!theatre) {
      await session.abortTransaction();
      return res.status(404).json({ message: "Theatre not found." });
    }

    const relatedShows = await Show.find({ theatre: theatre._id })
      .select("_id")
      .session(session)
      .lean();
    const showIds = relatedShows.map((s) => s._id);

    if (showIds.length > 0) {
      const activeBookings = await Booking.countDocuments({
        show: { $in: showIds },
        bookingStatus: "confirmed",
      }).session(session);

      if (activeBookings > 0) {
        await session.abortTransaction();
        return res.status(409).json({
          message: "Cannot delete theatre with active confirmed bookings.",
        });
      }
      await Show.deleteMany({ _id: { $in: showIds } }).session(session);
    }

    await theatre.deleteOne({ session });
    await session.commitTransaction();
    return res.status(200).json({ message: "Theatre deleted successfully." });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    await session.endSession();
  }
});

// --- SHOWS CRUD ---
const createShow = asyncHandler(async (req, res) => {
  const { movie, theatre, date, startTime, format, language, screenName, pricing } = req.body;

  const [movieDoc, theatreDoc] = await Promise.all([
    Movie.findById(movie),
    Theatre.findById(theatre),
  ]);

  if (!movieDoc) {
    return res.status(404).json({ message: "Selected movie not found." });
  }
  if (!theatreDoc) {
    return res.status(404).json({ message: "Selected theatre not found." });
  }

  const normalizedPricing = {
    Recliner: Number(pricing?.Recliner) || 650,
    Prime: Number(pricing?.Prime) || 380,
    Classic: Number(pricing?.Classic) || 240,
  };

  const { seatConfiguration, seatCategories, seats } = generateShowSeats(normalizedPricing);

  const show = await Show.create({
    movie: movieDoc._id,
    theatre: theatreDoc._id,
    date,
    startTime,
    format: format?.trim() || movieDoc.formats?.[0] || "2D",
    language: language?.trim() || movieDoc.language?.[0] || "English",
    screenName: screenName?.trim() || "Audi 1",
    seatConfiguration,
    seatCategories,
    pricing: normalizedPricing,
    seats,
  });

  const populatedShow = await Show.findById(show._id)
    .populate("movie", "title poster duration")
    .populate("theatre", "name city")
    .lean();

  const { seats: _seats, ...summary } = populatedShow;
  return res.status(201).json({
    message: "Show created successfully.",
    show: {
      ...summary,
      totalSeats: _seats.length,
      availableSeats: _seats.length,
    },
  });
});

const updateShow = asyncHandler(async (req, res) => {
  const show = await Show.findById(req.params.id);
  if (!show) {
    return res.status(404).json({ message: "Show not found." });
  }

  const scheduleFieldsChanged =
    (req.body.movie !== undefined && req.body.movie !== show.movie.toString()) ||
    (req.body.theatre !== undefined && req.body.theatre !== show.theatre.toString()) ||
    (req.body.date !== undefined && req.body.date !== show.date) ||
    (req.body.startTime !== undefined && req.body.startTime !== show.startTime) ||
    (req.body.screenName !== undefined && req.body.screenName.trim() !== show.screenName);

  if (scheduleFieldsChanged) {
    const activeBookings = await Booking.countDocuments({
      show: show._id,
      bookingStatus: "confirmed",
    });
    if (activeBookings > 0) {
      return res.status(409).json({
        message:
          "Cannot change movie, theatre, date, time, or screen for a show with active confirmed bookings.",
      });
    }
  }

  if (req.body.movie !== undefined) {
    const movieExists = await Movie.exists({ _id: req.body.movie });
    if (!movieExists) return res.status(404).json({ message: "Selected movie not found." });
    show.movie = req.body.movie;
  }
  if (req.body.theatre !== undefined) {
    const theatreExists = await Theatre.exists({ _id: req.body.theatre });
    if (!theatreExists) return res.status(404).json({ message: "Selected theatre not found." });
    show.theatre = req.body.theatre;
  }
  if (req.body.date !== undefined) show.date = req.body.date;
  if (req.body.startTime !== undefined) show.startTime = req.body.startTime;
  if (req.body.format !== undefined) show.format = req.body.format.trim();
  if (req.body.language !== undefined) show.language = req.body.language.trim();
  if (req.body.screenName !== undefined) show.screenName = req.body.screenName.trim();

  if (req.body.pricing) {
    const updatedPricing = {
      Recliner: Number(req.body.pricing.Recliner) || show.pricing.Recliner,
      Prime: Number(req.body.pricing.Prime) || show.pricing.Prime,
      Classic: Number(req.body.pricing.Classic) || show.pricing.Classic,
    };
    show.pricing = updatedPricing;
    show.seatCategories = show.seatCategories.map((cat) => ({
      ...cat.toObject(),
      price: updatedPricing[cat.name] || cat.price,
    }));
    show.seats = show.seats.map((seat) => {
      if (seat.status === "available") {
        seat.price = updatedPricing[seat.category] || seat.price;
      }
      return seat;
    });
  }

  await show.save();
  const populatedShow = await Show.findById(show._id)
    .populate("movie", "title poster duration")
    .populate("theatre", "name city")
    .lean();

  const { seats: _seats, ...summary } = populatedShow;
  return res.status(200).json({
    message: "Show updated successfully.",
    show: {
      ...summary,
      totalSeats: _seats.length,
      availableSeats: _seats.filter((s) => s.status === "available").length,
    },
  });
});

const deleteShow = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const show = await Show.findById(req.params.id).session(session);
    if (!show) {
      await session.abortTransaction();
      return res.status(404).json({ message: "Show not found." });
    }

    const activeBookings = await Booking.countDocuments({
      show: show._id,
      bookingStatus: "confirmed",
    }).session(session);

    if (activeBookings > 0) {
      await session.abortTransaction();
      return res.status(409).json({
        message: "Cannot delete show with active confirmed bookings.",
      });
    }

    await show.deleteOne({ session });
    await session.commitTransaction();
    return res.status(200).json({ message: "Show deleted successfully." });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    await session.endSession();
  }
});

// --- ADMIN BOOKINGS & VERIFICATION ---
const getAdminBookings = asyncHandler(async (req, res) => {
  const status = asPlainString(req.query.status);
  const search = asPlainString(req.query.search);
  const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const query = {};
  if (status === "confirmed" || status === "cancelled") {
    query.bookingStatus = status;
  }
  if (search) {
    query.bookingReference = new RegExp(escapeRegex(search.toUpperCase()), "i");
  }

  const [bookings, total] = await Promise.all([
    Booking.find(query)
      .populate({
        path: "show",
        select: "date startTime format language screenName movie theatre",
        populate: [
          { path: "movie", select: "title poster" },
          { path: "theatre", select: "name city" },
        ],
      })
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Booking.countDocuments(query),
  ]);

  return res.status(200).json({
    bookings,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

const verifyTicketReference = asyncHandler(async (req, res) => {
  const booking = await bookingService.verifyBookingByReference(req.params.reference);
  return res.status(200).json({ booking });
});

module.exports = {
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
};
