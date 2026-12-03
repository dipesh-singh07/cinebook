import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, Globe, MapPin, Star, Ticket } from "lucide-react";
import ImageWithFallback from "../components/ImageWithFallback";
import { useBooking } from "../context/BookingContext";
import { formatDateYMD, formatDisplayTime } from "../hooks/useDates";
import { getErrorMessage } from "../services/api";
import { movieService } from "../services/movieService";
import { showService } from "../services/showService";

const MovieDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { city, clearSelection, setSelectedShow } = useBooking();

  const [movie, setMovie] = useState(null);
  const [todayShows, setTodayShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadMovie = async () => {
      setLoading(true);
      setError("");
      try {
        const [movieRes, showsRes] = await Promise.all([
          movieService.getMovieById(id),
          showService.getShows({ movieId: id, city, date: formatDateYMD(new Date()) }).catch(() => ({
            shows: [],
          })),
        ]);
        if (active) {
          setMovie(movieRes.movie);
          setTodayShows(showsRes.shows || []);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Movie could not be loaded."));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadMovie();
    return () => {
      active = false;
    };
  }, [id, city]);

  const handleQuickShowSelect = (show) => {
    clearSelection();
    setSelectedShow(show);
    navigate(`/shows/${show._id}/seats`);
  };

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: "2rem" }}>
        <div className="skeleton-box" style={{ height: 420, borderRadius: "var(--radius-xl)" }} />
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="container" style={{ paddingTop: "3rem" }}>
        <div className="state-card">
          <h1>Movie Not Found</h1>
          <p style={{ color: "var(--muted)" }}>{error || "This movie does not exist."}</p>
          <Link to="/" className="btn btn-primary">
            Back to Movies
          </Link>
        </div>
      </div>
    );
  }

  const releaseFormatted = new Date(movie.releaseDate).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div>
      <section className="details-hero">
        <ImageWithFallback
          src={movie.backdrop}
          alt={`${movie.title} backdrop`}
          variant="backdrop"
          className="details-hero-bg"
          loading="eager"
        />
        <div className="details-hero-overlay" aria-hidden="true" />

        <div className="container details-hero-content">
          <ImageWithFallback
            src={movie.poster}
            alt={`${movie.title} poster`}
            variant="poster"
            className="details-poster"
            loading="eager"
          />

          <div className="details-info">
            <div>
              <Link to="/" className="btn btn-ghost btn-sm" style={{ paddingInline: 0 }}>
                <ArrowLeft size={15} aria-hidden="true" />
                Back to catalog
              </Link>
            </div>

            <div className="hero-badges">
              <span className="badge badge-rating">
                <Star size={14} fill="currentColor" aria-hidden="true" />
                {Number(movie.rating).toFixed(1)} / 10
              </span>
              <span className="badge">{movie.certificate || "UA"}</span>
              {movie.formats?.map((fmt) => (
                <span key={fmt} className="badge">
                  {fmt}
                </span>
              ))}
            </div>

            <h1 className="details-title">{movie.title}</h1>

            <div className="details-meta-row">
              <span className="details-meta-item">
                <Clock size={16} color="var(--available)" aria-hidden="true" />
                {Math.floor(movie.duration / 60)}h {movie.duration % 60}m ({movie.duration} mins)
              </span>
              <span className="details-meta-item">
                <Calendar size={16} color="var(--primary)" aria-hidden="true" />
                {releaseFormatted}
              </span>
              <span className="details-meta-item">
                <Globe size={16} color="var(--muted)" aria-hidden="true" />
                {movie.language?.join(", ")}
              </span>
            </div>

            <div className="chip-group">
              {movie.genre?.map((g) => (
                <span key={g} className="badge badge-primary">
                  {g}
                </span>
              ))}
            </div>

            <div style={{ marginTop: "0.5rem", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <Link to={`/movies/${movie._id}/showtimes`} className="btn btn-primary">
                <Ticket size={18} aria-hidden="true" />
                Book Tickets (7-Day Schedule)
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container details-body">
        <section className="panel-card">
          <div className="section-header" style={{ marginBottom: "1rem" }}>
            <div>
              <h2 style={{ fontSize: "1.35rem" }}>Today&apos;s Showtimes in {city}</h2>
              <p className="section-subtitle">
                Jump straight into seat selection or view the full 7-day calendar
              </p>
            </div>
            <Link to={`/movies/${movie._id}/showtimes`} className="btn btn-secondary btn-sm">
              All 7 Days
            </Link>
          </div>

          {todayShows.length === 0 ? (
            <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
              No remaining shows today in {city}.{" "}
              <Link to={`/movies/${movie._id}/showtimes`} style={{ color: "var(--primary)", fontWeight: 600 }}>
                Check upcoming days →
              </Link>
            </p>
          ) : (
            <div className="showtime-grid">
              {todayShows.slice(0, 8).map((show) => {
                const isSoldOut = show.availableSeats <= 0;
                return (
                  <button
                    key={show._id}
                    type="button"
                    disabled={isSoldOut}
                    className={`showtime-btn ${isSoldOut ? "sold-out" : ""}`}
                    onClick={() => handleQuickShowSelect(show)}
                  >
                    <span className="showtime-time">{formatDisplayTime(show.startTime)}</span>
                    <span className="showtime-meta" style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                      <MapPin size={10} aria-hidden="true" />
                      {show.theatre?.name?.split(":")[0]}
                    </span>
                    <span className="showtime-meta">
                      {show.format} • {isSoldOut ? "Sold Out" : `${show.availableSeats} left`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel-card">
          <h2 style={{ fontSize: "1.35rem", marginBottom: "0.75rem" }}>Synopsis</h2>
          <p style={{ color: "#d5d8e6", lineHeight: 1.7 }}>{movie.description}</p>
        </section>

        {movie.cast?.length > 0 && (
          <section className="panel-card">
            <h2 style={{ fontSize: "1.35rem" }}>Cast</h2>
            <div className="cast-grid">
              {movie.cast.map((member, idx) => (
                <div key={`${member.name}-${idx}`} className="cast-card">
                  <div className="cast-avatar" aria-hidden="true">
                    {member.name
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="cast-name">{member.name}</div>
                    <div className="cast-role">as {member.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default MovieDetailsPage;
