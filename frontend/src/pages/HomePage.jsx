import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Compass,
  Film,
  Flame,
  Globe,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
} from "lucide-react";
import HeroCarousel from "../components/HeroCarousel";
import ImageWithFallback from "../components/ImageWithFallback";
import MovieCard from "../components/MovieCard";
import { HeroSkeleton, MovieGridSkeleton } from "../components/SkeletonLoader";
import { useAuth } from "../context/AuthContext";
import { SUPPORTED_CITIES, useBooking } from "../context/BookingContext";
import { useDebounce } from "../hooks/useDebounce";
import { getErrorMessage } from "../services/api";
import { movieService } from "../services/movieService";

const EXPERIENCE_CARDS = [
  { key: "All", label: "ALL FORMATS", sub: "Complete Lineup" },
  { key: "IMAX 2D", label: "IMAX", sub: "Laser Projection" },
  { key: "4DX", label: "4DX", sub: "Motion & Effects" },
  { key: "Dolby Atmos", label: "DOLBY ATMOS", sub: "Spatial Audio" },
  { key: "3D", label: "REALD 3D", sub: "Immersive Depth" },
];

const HomePage = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const { city, setCity, searchQuery, setSearchQuery } = useBooking();
  const debouncedSearch = useDebounce(searchQuery, 280);

  const [menuView, setMenuView] = useState("discovery"); // discovery | topRated | featured
  const [featuredMovies, setFeaturedMovies] = useState([]);
  const [movies, setMovies] = useState([]);
  const [facets, setFacets] = useState({ genres: [], languages: [], formats: [] });

  const [selectedGenre, setSelectedGenre] = useState("All");
  const [selectedLanguage, setSelectedLanguage] = useState("All");
  const [selectedFormat, setSelectedFormat] = useState("All");
  const [cityOnly, setCityOnly] = useState(true);

  const [heroLoading, setHeroLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadFeatured = async () => {
      try {
        const data = await movieService.getMovies({ featured: true, limit: 6 });
        if (active) {
          setFeaturedMovies(data.movies || []);
        }
      } catch {
        // fallback handled gracefully
      } finally {
        if (active) setHeroLoading(false);
      }
    };
    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  const fetchMovies = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await movieService.getMovies({
        search: debouncedSearch,
        genre: selectedGenre,
        language: selectedLanguage,
        format: selectedFormat,
        featured: menuView === "featured" ? "true" : undefined,
        city: cityOnly ? city : "All",
      });
      setMovies(data.movies || []);
      if (data.facets) {
        setFacets(data.facets);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load movies."));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, selectedGenre, selectedLanguage, selectedFormat, menuView, cityOnly, city]);

  useEffect(() => {
    fetchMovies();
  }, [fetchMovies]);

  const displayedMovies = useMemo(() => {
    if (menuView === "topRated") {
      return [...movies].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
    return movies;
  }, [movies, menuView]);

  const topMoviesRail = useMemo(() => {
    const source = featuredMovies.length > 0 ? featuredMovies : movies;
    return [...source].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 4);
  }, [featuredMovies, movies]);

  const handleResetFilters = () => {
    setSelectedGenre("All");
    setSelectedLanguage("All");
    setSelectedFormat("All");
    setMenuView("discovery");
    setSearchQuery("");
  };

  const hasActiveFilter =
    selectedGenre !== "All" ||
    selectedLanguage !== "All" ||
    selectedFormat !== "All" ||
    menuView !== "discovery";

  return (
    <div className="container discovery-shell">
      {/* Left Sidebar (Filmax Menu & City Rail) */}
      <aside className="discovery-sidebar" aria-label="Discovery menu">
        <div className="sidebar-group">
          <p className="sidebar-label">MENU</p>
          <button
            type="button"
            className={`sidebar-item ${menuView === "discovery" ? "active" : ""}`}
            onClick={() => setMenuView("discovery")}
          >
            <Compass size={17} aria-hidden="true" />
            <span>Discovery</span>
          </button>
          <button
            type="button"
            className={`sidebar-item ${menuView === "topRated" ? "active" : ""}`}
            onClick={() => setMenuView("topRated")}
          >
            <Star size={17} aria-hidden="true" />
            <span>Top Rated</span>
          </button>
          <button
            type="button"
            className={`sidebar-item ${menuView === "featured" ? "active" : ""}`}
            onClick={() => setMenuView("featured")}
          >
            <Flame size={17} aria-hidden="true" />
            <span>Premieres</span>
          </button>
          {isAuthenticated && (
            <Link to="/my-bookings" className="sidebar-item">
              <Ticket size={17} aria-hidden="true" />
              <span>My Bookings</span>
            </Link>
          )}
        </div>

        <div className="sidebar-group">
          <p className="sidebar-label">CITIES</p>
          {SUPPORTED_CITIES.map((c) => (
            <button
              key={c}
              type="button"
              className={`sidebar-item ${cityOnly && city === c ? "active" : ""}`}
              onClick={() => {
                setCity(c);
                setCityOnly(true);
              }}
            >
              <MapPin size={16} aria-hidden="true" />
              <span>{c}</span>
            </button>
          ))}
          <button
            type="button"
            className={`sidebar-item ${!cityOnly ? "active" : ""}`}
            onClick={() => setCityOnly(false)}
          >
            <Globe size={16} aria-hidden="true" />
            <span>All Cities</span>
          </button>
        </div>

        {isAdmin && (
          <div className="sidebar-group">
            <p className="sidebar-label">WORKSPACE</p>
            <Link to="/admin" className="sidebar-item">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>Admin Studio</span>
            </Link>
          </div>
        )}
      </aside>

      {/* Center Stage */}
      <div className="discovery-center">
        {heroLoading ? <HeroSkeleton /> : <HeroCarousel movies={featuredMovies} />}

        {/* Experience / Format Strip */}
        <section className="experience-strip" aria-label="Filter by cinema experience">
          {EXPERIENCE_CARDS.map((exp) => {
            const active = selectedFormat === exp.key;
            return (
              <button
                key={exp.key}
                type="button"
                aria-pressed={active}
                className={`experience-tile ${active ? "active" : ""}`}
                onClick={() => setSelectedFormat(active && exp.key !== "All" ? "All" : exp.key)}
              >
                <span className="experience-logo">{exp.label}</span>
                <span className="experience-sub">{exp.sub}</span>
              </button>
            );
          })}
        </section>

        {/* Now Showing Catalog */}
        <section aria-label="Recommended movies catalog">
          <div className="section-header" style={{ marginBottom: "1rem" }}>
            <div>
              <h1 className="section-title">
                {menuView === "topRated"
                  ? `Top Rated in ${cityOnly ? city : "India"}`
                  : menuView === "featured"
                    ? "Featured Premieres"
                    : cityOnly
                      ? `Now Showing in ${city}`
                      : "All CineBook Movies"}
              </h1>
              <p className="section-subtitle">
                {displayedMovies.length} {displayedMovies.length === 1 ? "movie" : "movies"} ready for seat booking
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
              <label htmlFor="filter-language" className="visually-hidden">
                Language
              </label>
              <select
                id="filter-language"
                className="filter-select"
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
              >
                <option value="All">All Languages</option>
                {facets.languages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>

              {hasActiveFilter && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
                  Reset
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <MovieGridSkeleton count={6} />
          ) : error ? (
            <div className="state-card" role="alert">
              <Film size={36} color="var(--primary)" aria-hidden="true" />
              <h2>Could not load movies</h2>
              <p style={{ color: "var(--muted)" }}>{error}</p>
              <button type="button" className="btn btn-primary" onClick={fetchMovies}>
                <RefreshCw size={16} aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : displayedMovies.length === 0 ? (
            <div className="state-card">
              <Film size={36} color="var(--muted)" aria-hidden="true" />
              <h2>No matching movies found</h2>
              <p style={{ color: "var(--muted)" }}>
                Try resetting your genre, format, or language filters, or switch to All Cities.
              </p>
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
                <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
                  Reset Filters
                </button>
                {cityOnly && (
                  <button type="button" className="btn btn-primary" onClick={() => setCityOnly(false)}>
                    Browse All Cities
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="movies-grid">
              {displayedMovies.map((movie) => (
                <MovieCard key={movie._id} movie={movie} />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right Rail (Top Movies & Favorite Genres) */}
      <aside className="discovery-rail" aria-label="Top rated movies and genres">
        <div className="rail-card">
          <div className="rail-header">
            <h2 className="rail-title">Top Movies</h2>
            <Sparkles size={16} color="var(--primary)" aria-hidden="true" />
          </div>

          <div className="top-movies-list">
            {topMoviesRail.map((movie) => (
              <Link key={movie._id} to={`/movies/${movie._id}`} className="top-movie-item">
                <ImageWithFallback
                  src={movie.poster}
                  alt={movie.title}
                  variant="poster"
                  className="top-movie-thumb"
                />
                <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                  <span className="mini-tag" style={{ alignSelf: "flex-start" }}>
                    {movie.certificate || "UA"}
                  </span>
                  <div className="top-movie-title">{movie.title}</div>
                  <div className="top-movie-genre">{movie.genre?.slice(0, 2).join(" • ")}</div>
                  <div className="top-movie-rating">
                    <Star size={12} fill="#fbbf24" color="#fbbf24" aria-hidden="true" />
                    <span>{Number(movie.rating).toFixed(1)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <button
            type="button"
            className="btn-outline-accent"
            onClick={() => setMenuView("topRated")}
          >
            See All Top Rated
          </button>
        </div>

        <div className="rail-card">
          <h2 className="rail-title" style={{ marginBottom: "0.85rem" }}>
            Favorite Genres
          </h2>
          <div className="chip-group" role="group" aria-label="Filter by genre">
            {["All", ...facets.genres].map((g) => (
              <button
                key={g}
                type="button"
                className="filter-chip"
                aria-pressed={selectedGenre === g}
                onClick={() => setSelectedGenre(g)}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default HomePage;
