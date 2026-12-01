const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const { connectDB, verifyDBConnection } = require("../config/db");
const User = require("../models/User");
const Movie = require("../models/Movie");
const Theatre = require("../models/Theatre");
const Show = require("../models/Show");
const { generateShowSeats } = require("../utils/seatGenerator");

const formatDateYMD = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getUpcomingDates = (days = 7) => {
  const result = [];
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  for (let i = 0; i < days; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    result.push(formatDateYMD(d));
  }
  return result;
};

const SEED_MOVIES = [
  {
    title: "Dune: Part Two",
    description:
      "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the known universe, he endeavors to prevent a terrible future only he can foresee.",
    poster: "https://upload.wikimedia.org/wikipedia/en/5/52/Dune_Part_Two_poster.jpeg",
    backdrop: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1600&q=80",
    genre: ["Sci-Fi", "Adventure", "Drama"],
    language: ["English", "Hindi"],
    formats: ["IMAX 2D", "2D", "4DX", "Dolby Atmos"],
    duration: 166,
    releaseDate: new Date("2024-03-01"),
    rating: 8.8,
    certificate: "UA",
    featured: true,
    cast: [
      { name: "Timothée Chalamet", role: "Paul Atreides" },
      { name: "Zendaya", role: "Chani" },
      { name: "Rebecca Ferguson", role: "Lady Jessica" },
      { name: "Javier Bardem", role: "Stilgar" },
      { name: "Austin Butler", role: "Feyd-Rautha" },
    ],
  },
  {
    title: "Oppenheimer",
    description:
      "The story of American theoretical physicist J. Robert Oppenheimer and his pivotal role in developing the first nuclear weapons during World War II, and the political fallout that shaped the modern era.",
    poster: "https://upload.wikimedia.org/wikipedia/en/4/4a/Oppenheimer_%28film%29.jpg",
    backdrop: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1600&q=80",
    genre: ["Drama", "Thriller", "History"],
    language: ["English", "Hindi"],
    formats: ["IMAX 2D", "2D", "Dolby Atmos"],
    duration: 180,
    releaseDate: new Date("2023-07-21"),
    rating: 8.6,
    certificate: "UA",
    featured: true,
    cast: [
      { name: "Cillian Murphy", role: "J. Robert Oppenheimer" },
      { name: "Emily Blunt", role: "Kitty Oppenheimer" },
      { name: "Matt Damon", role: "Leslie Groves" },
      { name: "Robert Downey Jr.", role: "Lewis Strauss" },
    ],
  },
  {
    title: "Interstellar",
    description:
      "When Earth becomes uninhabitable in the future, a farmer and ex-NASA pilot is tasked to pilot a spacecraft, along with a team of researchers, to find a new planet for humans through a newly discovered wormhole.",
    poster: "https://upload.wikimedia.org/wikipedia/en/b/bc/Interstellar_film_poster.jpg",
    backdrop: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1600&q=80",
    genre: ["Sci-Fi", "Adventure", "Drama"],
    language: ["English"],
    formats: ["IMAX 2D", "2D"],
    duration: 169,
    releaseDate: new Date("2014-11-07"),
    rating: 9.0,
    certificate: "UA",
    featured: true,
    cast: [
      { name: "Matthew McConaughey", role: "Joseph Cooper" },
      { name: "Anne Hathaway", role: "Amelia Brand" },
      { name: "Jessica Chastain", role: "Murphy Cooper" },
      { name: "Michael Caine", role: "Professor Brand" },
    ],
  },
  {
    title: "Spider-Man: Across the Spider-Verse",
    description:
      "Miles Morales catapults across the Multiverse, where he encounters a team of Spider-People charged with protecting its very existence. When the heroes clash on how to handle a new threat, Miles must redefine what it means to be a hero.",
    poster: "https://upload.wikimedia.org/wikipedia/en/b/b4/Spider-Man-_Across_the_Spider-Verse_poster.jpg",
    backdrop: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1600&q=80",
    genre: ["Animation", "Action", "Adventure"],
    language: ["English", "Hindi"],
    formats: ["2D", "IMAX 2D", "4DX"],
    duration: 140,
    releaseDate: new Date("2023-06-02"),
    rating: 8.7,
    certificate: "U",
    featured: true,
    cast: [
      { name: "Shameik Moore", role: "Miles Morales" },
      { name: "Hailee Steinfeld", role: "Gwen Stacy" },
      { name: "Oscar Isaac", role: "Miguel O'Hara" },
      { name: "Jake Johnson", role: "Peter B. Parker" },
    ],
  },
  {
    title: "Inception",
    description:
      "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O., navigating shifting layers of reality and memory.",
    poster: "https://upload.wikimedia.org/wikipedia/en/2/2e/Inception_%282010%29_theatrical_poster.jpg",
    backdrop: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1600&q=80",
    genre: ["Sci-Fi", "Action", "Thriller"],
    language: ["English", "Hindi"],
    formats: ["2D", "IMAX 2D", "Dolby Atmos"],
    duration: 148,
    releaseDate: new Date("2010-07-16"),
    rating: 8.8,
    certificate: "UA",
    featured: false,
    cast: [
      { name: "Leonardo DiCaprio", role: "Dom Cobb" },
      { name: "Joseph Gordon-Levitt", role: "Arthur" },
      { name: "Tom Hardy", role: "Eames" },
      { name: "Marion Cotillard", role: "Mal" },
    ],
  },
  {
    title: "The Dark Knight",
    description:
      "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.",
    poster: "https://upload.wikimedia.org/wikipedia/en/1/1c/The_Dark_Knight_%282008_film%29.jpg",
    backdrop: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1600&q=80",
    genre: ["Action", "Crime", "Thriller"],
    language: ["English"],
    formats: ["IMAX 2D", "2D"],
    duration: 152,
    releaseDate: new Date("2008-07-18"),
    rating: 9.1,
    certificate: "UA",
    featured: false,
    cast: [
      { name: "Christian Bale", role: "Bruce Wayne" },
      { name: "Heath Ledger", role: "The Joker" },
      { name: "Aaron Eckhart", role: "Harvey Dent" },
      { name: "Gary Oldman", role: "James Gordon" },
    ],
  },
  {
    title: "Kalki 2898 AD",
    description:
      "A modern-day avatar of Vishnu descends to Earth in a dystopian future to protect humanity from evil forces rising inside the floating Complex of Kasi.",
    poster: "https://upload.wikimedia.org/wikipedia/en/4/4c/Kalki_2898_AD.jpg",
    backdrop: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80",
    genre: ["Sci-Fi", "Action", "Adventure"],
    language: ["Telugu", "Hindi", "Tamil"],
    formats: ["IMAX 2D", "2D", "4DX", "Dolby Atmos"],
    duration: 181,
    releaseDate: new Date("2024-06-27"),
    rating: 8.1,
    certificate: "UA",
    featured: false,
    cast: [
      { name: "Prabhas", role: "Bhairava" },
      { name: "Amitabh Bachchan", role: "Ashwatthama" },
      { name: "Deepika Padukone", role: "SUM-80" },
      { name: "Kamal Haasan", role: "Supreme Yaskin" },
    ],
  },
  {
    title: "Jawan",
    description:
      "A prison warden recruits inmates to commit outrageous crimes that shed light on corruption and injustice, sparking a high-octane confrontation across generations.",
    poster: "https://upload.wikimedia.org/wikipedia/en/3/39/Jawan_film_poster.jpg",
    backdrop: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1600&q=80",
    genre: ["Action", "Thriller", "Drama"],
    language: ["Hindi", "Tamil", "Telugu"],
    formats: ["2D", "IMAX 2D", "Dolby Atmos"],
    duration: 169,
    releaseDate: new Date("2023-09-07"),
    rating: 8.0,
    certificate: "UA",
    featured: false,
    cast: [
      { name: "Shah Rukh Khan", role: "Vikram Rathore / Azad" },
      { name: "Nayanthara", role: "Narmada Rai" },
      { name: "Vijay Sethupathi", role: "Kalee Gaikwad" },
      { name: "Priyamani", role: "Lakshmi" },
    ],
  },
  {
    title: "Inside Out 2",
    description:
      "Teenager Riley's mind headquarters undergoes a sudden demolition to make room for something entirely unexpected: new Emotions! Joy, Sadness, Anger, Fear and Disgust aren't sure how to feel when Anxiety shows up.",
    poster: "https://upload.wikimedia.org/wikipedia/en/f/f7/Inside_Out_2_poster.jpg",
    backdrop: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1600&q=80",
    genre: ["Animation", "Comedy", "Drama"],
    language: ["English", "Hindi"],
    formats: ["2D", "3D", "4DX"],
    duration: 96,
    releaseDate: new Date("2024-06-14"),
    rating: 8.2,
    certificate: "U",
    featured: false,
    cast: [
      { name: "Amy Poehler", role: "Joy" },
      { name: "Maya Hawke", role: "Anxiety" },
      { name: "Phyllis Smith", role: "Sadness" },
      { name: "Ayo Edebiri", role: "Envy" },
    ],
  },
  {
    title: "Deadpool & Wolverine",
    description:
      "A listless Wade Wilson toils away in civilian life until his homeworld faces an existential threat, forcing a reluctant Wolverine to team up with him across timelines.",
    poster: "https://upload.wikimedia.org/wikipedia/en/4/4c/Deadpool_%26_Wolverine_poster.jpg",
    backdrop: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=80",
    genre: ["Action", "Comedy", "Sci-Fi"],
    language: ["English", "Hindi"],
    formats: ["IMAX 2D", "2D", "3D", "4DX"],
    duration: 128,
    releaseDate: new Date("2024-07-26"),
    rating: 8.3,
    certificate: "A",
    featured: false,
    cast: [
      { name: "Ryan Reynolds", role: "Wade Wilson / Deadpool" },
      { name: "Hugh Jackman", role: "Logan / Wolverine" },
      { name: "Emma Corrin", role: "Cassandra Nova" },
      { name: "Matthew Macfadyen", role: "Mr. Paradox" },
    ],
  },
];

const SEED_THEATRES = [
  {
    name: "PVR Director's Cut: Ambience Mall",
    address: "3rd Floor, Ambience Mall, Vasant Kunj, New Delhi",
    city: "Delhi-NCR",
    facilities: ["Dolby Atmos", "Recliner Seats", "Gourmet Dining", "Valet Parking"],
  },
  {
    name: "INOX Megaplex: DLF CyberHub",
    address: "DLF Cyber City, Phase 2, Gurugram, Delhi-NCR",
    city: "Delhi-NCR",
    facilities: ["IMAX Laser", "4DX", "Dolby Atmos", "Wheelchair Access"],
  },
  {
    name: "PVR ICON: Phoenix Palladium",
    address: "4th Floor, High Street Phoenix, Lower Parel, Mumbai",
    city: "Mumbai",
    facilities: ["IMAX Laser", "Dolby Atmos", "Recliner Seats", "F&B Counter"],
  },
  {
    name: "Cinépolis VIP: Jio World Drive",
    address: "Bandra Kurla Complex, Bandra East, Mumbai",
    city: "Mumbai",
    facilities: ["VIP Lounge", "4DX", "Dolby Atmos", "Valet Parking"],
  },
  {
    name: "PVR Superplex: Forum Mall Koramangala",
    address: "Hosur Road, Koramangala, Bengaluru",
    city: "Bengaluru",
    facilities: ["IMAX 2D", "4DX", "Dolby Atmos", "F&B Counter"],
  },
  {
    name: "INOX Insignia: Orion Mall",
    address: "Brigade Gateway, Malleshwaram West, Bengaluru",
    city: "Bengaluru",
    facilities: ["Laser Projection", "Recliner Seats", "Insignia Dining", "Parking"],
  },
];

const SHOW_SLOTS = [
  { startTime: "10:30", screenName: "Audi 1", priceBoost: 0 },
  { startTime: "13:45", screenName: "Audi 2", priceBoost: 30 },
  { startTime: "17:15", screenName: "IMAX Audi", priceBoost: 70 },
  { startTime: "20:30", screenName: "Audi 1", priceBoost: 100 },
  { startTime: "22:45", screenName: "Audi 3", priceBoost: 50 },
];

const seedDatabase = async ({ onlyIfEmpty = false } = {}) => {
  await verifyDBConnection();

  if (onlyIfEmpty) {
    const existingMovies = await Movie.countDocuments();
    if (existingMovies > 0) {
      return { skipped: true, existingMovies };
    }
    console.log("CineBook catalog is empty — running initial idempotent seed...");
  } else {
    console.log("Database connection verified. Starting idempotent seed...");
  }

  // 1. Seed Users safely without overwriting existing accounts
  const demoPasswordHash = await bcrypt.hash("User@1234", 10);
  const adminPasswordHash = await bcrypt.hash("Admin@1234", 10);

  await User.updateOne(
    { email: "user@cinebook.in" },
    {
      $setOnInsert: {
        name: "Aarav Sharma",
        email: "user@cinebook.in",
        password: demoPasswordHash,
        role: "user",
      },
    },
    { upsert: true }
  );

  await User.updateOne(
    { email: "admin@cinebook.in" },
    {
      $setOnInsert: {
        name: "CineBook Admin",
        email: "admin@cinebook.in",
        password: adminPasswordHash,
        role: "admin",
      },
    },
    { upsert: true }
  );
  console.log("Users verified (user@cinebook.in, admin@cinebook.in)");

  // 2. Seed Movies idempotently
  const movieDocs = [];
  for (const movieData of SEED_MOVIES) {
    await Movie.updateOne(
      { title: movieData.title },
      { $setOnInsert: movieData },
      { upsert: true }
    );
    const doc = await Movie.findOne({ title: movieData.title });
    movieDocs.push(doc);
  }
  console.log(`Movies verified: ${movieDocs.length} movies ready`);

  // 3. Seed Theatres idempotently
  const theatreDocs = [];
  for (const theatreData of SEED_THEATRES) {
    await Theatre.updateOne(
      { name: theatreData.name, city: theatreData.city },
      { $setOnInsert: theatreData },
      { upsert: true }
    );
    const doc = await Theatre.findOne({ name: theatreData.name, city: theatreData.city });
    theatreDocs.push(doc);
  }
  console.log(`Theatres verified: ${theatreDocs.length} theatres ready`);

  // 4. Seed 7 days of Shows across all cities and movies idempotently
  const dates = getUpcomingDates(7);
  let createdShowsCount = 0;

  for (let dayIdx = 0; dayIdx < dates.length; dayIdx += 1) {
    const date = dates[dayIdx];

    for (let tIdx = 0; tIdx < theatreDocs.length; tIdx += 1) {
      const theatre = theatreDocs[tIdx];

      for (let slotIdx = 0; slotIdx < SHOW_SLOTS.length; slotIdx += 1) {
        const movie = movieDocs[(dayIdx + tIdx * 2 + slotIdx) % movieDocs.length];
        const slot = SHOW_SLOTS[slotIdx];
        const format = movie.formats[slotIdx % movie.formats.length] || "2D";
        const language = movie.language[slotIdx % movie.language.length] || "English";

        const pricing = {
          Recliner: 620 + slot.priceBoost,
          Prime: 360 + Math.round(slot.priceBoost * 0.6),
          Classic: 220 + Math.round(slot.priceBoost * 0.4),
        };

        const existingShow = await Show.findOne({
          theatre: theatre._id,
          date,
          startTime: slot.startTime,
          screenName: slot.screenName,
        }).select("_id");

        if (existingShow) {
          continue;
        }

        const { seatConfiguration, seatCategories, seats } = generateShowSeats(pricing);

        if ((slotIdx + tIdx) % 2 === 0) {
          const presetBooked = new Set(["D5", "D6", "E6", "E7", "G4", "G5"]);
          for (const s of seats) {
            if (presetBooked.has(s.seatNumber)) {
              s.status = "booked";
            }
          }
        }

        await Show.create({
          movie: movie._id,
          theatre: theatre._id,
          date,
          startTime: slot.startTime,
          format,
          language,
          screenName: slot.screenName,
          seatConfiguration,
          seatCategories,
          pricing,
          seats,
        });
        createdShowsCount += 1;
      }
    }
  }

  console.log(`Shows seeded: ${createdShowsCount} new upcoming shows created across ${dates.length} days`);
  console.log("Seed completed successfully!");
  return { skipped: false, movies: movieDocs.length, theatres: theatreDocs.length, createdShowsCount };
};

const runCliSeed = async () => {
  try {
    await connectDB();
    await seedDatabase({ onlyIfEmpty: false });
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  runCliSeed();
}

module.exports = { seedDatabase };
