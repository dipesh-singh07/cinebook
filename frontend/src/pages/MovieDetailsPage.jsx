import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, Globe, Star, Ticket } from "lucide-react";
import ImageWithFallback from "../components/ImageWithFallback";
import { getErrorMessage } from "../services/api";
import { movieService } from "../services/movieService";

const MovieDetailsPage = () => {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadMovie = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await movieService.getMovieById(id);
        if (active) setMovie(data.movie);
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
  }, [id]);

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

            <div style={{ marginTop: "0.5rem" }}>
              <Link to={`/movies/${movie._id}/showtimes`} className="btn btn-primary">
                <Ticket size={18} aria-hidden="true" />
                Book Tickets
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container details-body">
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
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{member.name}</div>
                    <div style={{ color: "var(--muted)", fontSize: "0.82rem" }}>
                      as {member.role}
                    </div>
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
