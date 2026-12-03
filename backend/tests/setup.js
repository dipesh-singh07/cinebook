process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "cinebook-test-secret-key-at-least-32-chars";

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const request = require("supertest");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

const app = require("../server");
const User = require("../models/User");
const Movie = require("../models/Movie");
const Theatre = require("../models/Theatre");
const Show = require("../models/Show");
const Booking = require("../models/Booking");
const { generateShowSeats } = require("../utils/seatGenerator");
const { formatDateYMD } = require("../utils/sanitize");

let replSet;

const startTestDB = async () => {
  if (!replSet) {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: "wiredTiger" },
    });
  }
  const uri = replSet.getUri();
  await mongoose.connect(uri, { dbName: "cinebook_test" });
  await Promise.all([
    User.init(),
    Movie.init(),
    Theatre.init(),
    Show.init(),
    Booking.init(),
  ]);
};

const clearTestDB = async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
};

const stopTestDB = async () => {
  await mongoose.disconnect();
  if (replSet) {
    await replSet.stop();
    replSet = null;
  }
};

const createAuthenticatedUser = async ({
  name = "Test User",
  email = "testuser@cinebook.in",
  password = "Password@123",
  role = "user",
} = {}) => {
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role,
  });

  const agent = request.agent(app);
  const loginRes = await agent.post("/api/auth/login").send({ email, password });
  if (loginRes.status !== 200) {
    throw new Error(`Test login failed: ${loginRes.status} ${JSON.stringify(loginRes.body)}`);
  }
  return { user, agent, loginRes };
};

const getFutureDateYMD = (daysAhead = 2) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return formatDateYMD(d);
};

const getPastDateYMD = (daysAgo = 2) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatDateYMD(d);
};

const createCatalogFixture = async () => {
  const movieA = await Movie.create({
    title: "Dune: Part Two",
    description: "Epic sci-fi saga across Arrakis.",
    poster: "https://example.com/dune-poster.jpg",
    backdrop: "https://example.com/dune-backdrop.jpg",
    genre: ["Sci-Fi", "Adventure"],
    language: ["English", "Hindi"],
    formats: ["IMAX 2D", "2D"],
    duration: 166,
    releaseDate: new Date("2024-03-01"),
    rating: 8.8,
    certificate: "UA",
    featured: true,
  });

  const movieB = await Movie.create({
    title: "Mumbai Exclusive",
    description: "Drama screening only in Mumbai.",
    poster: "https://example.com/mumbai-poster.jpg",
    backdrop: "https://example.com/mumbai-backdrop.jpg",
    genre: ["Drama"],
    language: ["Hindi"],
    formats: ["2D"],
    duration: 130,
    releaseDate: new Date("2024-05-10"),
    rating: 8.1,
    certificate: "U",
    featured: false,
  });

  const delhiTheatre = await Theatre.create({
    name: "PVR Ambience",
    address: "Vasant Kunj, New Delhi",
    city: "Delhi-NCR",
    facilities: ["IMAX", "Dolby Atmos"],
  });

  const mumbaiTheatre = await Theatre.create({
    name: "PVR ICON",
    address: "Lower Parel, Mumbai",
    city: "Mumbai",
    facilities: ["IMAX"],
  });

  const pricing = { Recliner: 600, Prime: 350, Classic: 200 };
  const layout = generateShowSeats(pricing);

  const futureShow = await Show.create({
    movie: movieA._id,
    theatre: delhiTheatre._id,
    date: getFutureDateYMD(2),
    startTime: "19:30",
    format: "IMAX 2D",
    language: "English",
    screenName: "Audi 1",
    ...layout,
    pricing,
  });

  const mumbaiShow = await Show.create({
    movie: movieB._id,
    theatre: mumbaiTheatre._id,
    date: getFutureDateYMD(2),
    startTime: "20:00",
    format: "2D",
    language: "Hindi",
    screenName: "Audi 2",
    ...generateShowSeats(pricing),
    pricing,
  });

  const pastShow = await Show.create({
    movie: movieA._id,
    theatre: delhiTheatre._id,
    date: getPastDateYMD(2),
    startTime: "10:00",
    format: "2D",
    language: "English",
    screenName: "Audi 3",
    ...generateShowSeats(pricing),
    pricing,
  });

  return {
    movieA,
    movieB,
    delhiTheatre,
    mumbaiTheatre,
    futureShow,
    mumbaiShow,
    pastShow,
  };
};

module.exports = {
  app,
  startTestDB,
  clearTestDB,
  stopTestDB,
  createAuthenticatedUser,
  createCatalogFixture,
  getFutureDateYMD,
  getPastDateYMD,
};
