import { useCallback, useEffect, useState } from "react";
import { Film, RefreshCw } from "lucide-react";
import HeroCarousel from "../components/HeroCarousel";
import MovieCard from "../components/MovieCard";
import MovieFilters from "../components/MovieFilters";
import { HeroSkeleton, MovieGridSkeleton } from "../components/SkeletonLoader";
import { useBooking } from "../context/BookingContext";
import { useDebounce } from "../hooks/useDebounce";
import { getErrorMessage } from "../services/api";
import { movieService } from "../services/movieService";

const HomePage = () => {
  const { city, searchQuery, setSearchQuery } = useBooking();
  const debouncedSearch = useDebounce(searchQuery, 280);

  const [featuredMovies, setFeaturedMovies] = useState([]);
  const [movies, setMovies] = useState([]);
  const [facets, setFacets] = useState({ genres: [], languages: [], formats: [] });

  const [selectedGenre, setSelectedGenre] = useState("All");
  const [selectedLanguage, setSelectedLanguage] = useState("All");
  const [selectedFormat, setSelectedFormat] = useState("All");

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
  }, [debouncedSearch, selectedGenre, selectedLanguage, selectedFormat]);

  useEffect(() => {
    fetchMovies();
  }, [fetchMovies]);

  const handleResetFilters = () => {
    setSelectedGenre("All");
    setSelectedLanguage("All");
    setSelectedFormat("All");
    setSearchQuery("");
  };

  return (
    <div className="container">
      {heroLoading ? <HeroSkeleton /> : <HeroCarousel movies={featuredMovies} />}

      <section aria-label="Recommended movies catalog">
        <div className="section-header">
          <div>
            <h1 className="section-title">Now Showing in {city}</h1>
            <p className="section-subtitle">
              Book IMAX, 4DX, and Dolby Atmos seats across top theatres in {city}
            </p>
          </div>
          {!loading && !error && (
            <span className="badge">
              {movies.length} {movies.length === 1 ? "movie" : "movies"} available
            </span>
          )}
        </div>

        <MovieFilters
          genres={facets.genres}
          languages={facets.languages}
          formats={facets.formats}
          selectedGenre={selectedGenre}
          selectedLanguage={selectedLanguage}
          selectedFormat={selectedFormat}
          onGenreChange={setSelectedGenre}
          onLanguageChange={setSelectedLanguage}
          onFormatChange={setSelectedFormat}
          onReset={handleResetFilters}
        />

        {loading ? (
          <MovieGridSkeleton count={8} />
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
        ) : movies.length === 0 ? (
          <div className="state-card">
            <Film size={36} color="var(--muted)" aria-hidden="true" />
            <h2>No matching movies found</h2>
            <p style={{ color: "var(--muted)" }}>
              Try clearing your search query or adjusting the genre, language, or format filters.
            </p>
            <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="movies-grid">
            {movies.map((movie) => (
              <MovieCard key={movie._id} movie={movie} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default HomePage;
