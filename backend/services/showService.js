const Show = require("../models/Show");
const Theatre = require("../models/Theatre");
const AppError = require("../utils/AppError");
const { asPlainString, formatDateYMD, formatTimeHHMM } = require("../utils/sanitize");

const buildUpcomingCondition = (now = new Date()) => {
  const today = formatDateYMD(now);
  const currentTime = formatTimeHHMM(now);
  return {
    $or: [
      { date: { $gt: today } },
      { date: today, startTime: { $gt: currentTime } },
    ],
  };
};

/**
 * Lazily releases expired seat holds on a show back to "available".
 */
const releaseExpiredHoldsForShow = async (showId, now = new Date()) => {
  await Show.updateOne(
    {
      _id: showId,
      seats: {
        $elemMatch: {
          status: "held",
          holdExpiresAt: { $lte: now },
        },
      },
    },
    {
      $set: {
        "seats.$[expired].status": "available",
        "seats.$[expired].heldBy": null,
        "seats.$[expired].holdExpiresAt": null,
      },
    },
    {
      arrayFilters: [
        {
          "expired.status": "held",
          "expired.holdExpiresAt": { $lte: now },
        },
      ],
    }
  );
};

const isSeatCurrentlyAvailable = (seat, now = new Date()) => {
  if (seat.status === "available") return true;
  if (seat.status === "held" && seat.holdExpiresAt && new Date(seat.holdExpiresAt) <= now) {
    return true;
  }
  return false;
};

const normalizeSeatForClient = (seat, viewerUserId = null, now = new Date()) => {
  const isExpiredHold =
    seat.status === "held" && seat.holdExpiresAt && new Date(seat.holdExpiresAt) <= now;

  const effectiveStatus = isExpiredHold ? "available" : seat.status;
  const heldByMe =
    effectiveStatus === "held" &&
    Boolean(viewerUserId && seat.heldBy && seat.heldBy.toString() === viewerUserId.toString());

  return {
    seatNumber: seat.seatNumber,
    row: seat.row,
    number: seat.number,
    category: seat.category,
    price: seat.price,
    status: effectiveStatus,
    heldByMe,
    holdExpiresAt: effectiveStatus === "held" ? seat.holdExpiresAt : null,
  };
};

const listShows = async (rawQuery = {}) => {
  const movieId = asPlainString(rawQuery.movieId) || asPlainString(rawQuery.movie);
  const city = asPlainString(rawQuery.city);
  const date = asPlainString(rawQuery.date);
  const format = asPlainString(rawQuery.format);
  const language = asPlainString(rawQuery.language);
  const includePast = asPlainString(rawQuery.includePast) === "true";

  const pageNum = rawQuery.page ? Math.max(1, parseInt(rawQuery.page, 10) || 1) : null;
  const limitNum = rawQuery.limit ? Math.min(100, Math.max(1, parseInt(rawQuery.limit, 10) || 40)) : null;

  const andConditions = [];
  if (movieId) andConditions.push({ movie: movieId });
  if (date) andConditions.push({ date });
  if (format && format !== "All") andConditions.push({ format });
  if (language && language !== "All") andConditions.push({ language });

  if (!includePast) {
    andConditions.push(buildUpcomingCondition(new Date()));
  }

  if (city && city !== "All") {
    const cityTheatres = await Theatre.find({ city }).select("_id").lean();
    const theatreIds = cityTheatres.map((t) => t._id);
    if (theatreIds.length === 0) {
      return {
        shows: [],
        pagination: pageNum ? { page: pageNum, limit: limitNum || 40, total: 0, pages: 0 } : undefined,
      };
    }
    andConditions.push({ theatre: { $in: theatreIds } });
  }

  const query = andConditions.length > 0 ? { $and: andConditions } : {};

  let findQuery = Show.find(query)
    .populate("movie", "title poster duration certificate language formats")
    .populate("theatre", "name address city facilities")
    .sort({ date: 1, startTime: 1 });

  let total = null;
  if (pageNum && limitNum) {
    const skip = (pageNum - 1) * limitNum;
    total = await Show.countDocuments(query);
    findQuery = findQuery.skip(skip).limit(limitNum);
  } else if (limitNum) {
    findQuery = findQuery.limit(limitNum);
  }

  const shows = await findQuery.lean();
  const now = new Date();

  const formattedShows = shows.map((show) => {
    const totalSeats = show.seats?.length || 0;
    const availableSeats =
      show.seats?.filter((s) => isSeatCurrentlyAvailable(s, now)).length || 0;
    const { seats, ...showWithoutSeatGrid } = show;
    return {
      ...showWithoutSeatGrid,
      totalSeats,
      availableSeats,
    };
  });

  const result = { shows: formattedShows };
  if (pageNum && limitNum) {
    result.pagination = {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    };
  }
  return result;
};

const getShowDetail = async (showId, viewerUserId = null) => {
  await releaseExpiredHoldsForShow(showId);

  const show = await Show.findById(showId)
    .populate("movie", "title poster backdrop duration genre language formats certificate rating")
    .populate("theatre", "name address city facilities")
    .lean();

  if (!show) {
    throw new AppError("Show not found.", 404);
  }

  const now = new Date();
  const normalizedSeats = (show.seats || []).map((seat) =>
    normalizeSeatForClient(seat, viewerUserId, now)
  );
  const totalSeats = normalizedSeats.length;
  const availableSeats = normalizedSeats.filter((s) => s.status === "available").length;

  return {
    ...show,
    seats: normalizedSeats,
    totalSeats,
    availableSeats,
  };
};

module.exports = {
  buildUpcomingCondition,
  releaseExpiredHoldsForShow,
  isSeatCurrentlyAvailable,
  normalizeSeatForClient,
  listShows,
  getShowDetail,
};
