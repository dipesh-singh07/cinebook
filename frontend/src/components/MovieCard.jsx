import { Link } from "react-router-dom";
import { Clock, Star, Ticket } from "lucide-react";
import ImageWithFallback from "./ImageWithFallback";

const MovieCard = ({ movie }) => {
  return (
    <article className="movie-card">
      <Link to={`/movies/${movie._id}`} className="movie-card-link">
        <div className="movie-poster-wrap">
          <ImageWithFallback
            src={movie.poster}
            alt={`${movie.title} poster`}
            variant="poster"
            className="movie-poster-img"
          />
          <div className="movie-poster-overlay">
            <span className="badge badge-rating">
              <Star size={12} fill="currentColor" aria-hidden="true" />
              {Number(movie.rating).toFixed(1)}
            </span>
            <span className="badge">{movie.certificate || "UA"}</span>
          </div>
        </div>

        <div className="movie-card-body">
          <h3 className="movie-card-title">{movie.title}</h3>
          <p className="movie-card-meta">
            {movie.genre?.slice(0, 2).join(" • ")} •{" "}
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.2rem" }}>
              <Clock size={12} aria-hidden="true" />
              {movie.duration}m
            </span>
          </p>
          <div className="movie-card-tags">
            {movie.language?.slice(0, 2).map((lang) => (
              <span key={lang} className="mini-tag">
                {lang}
              </span>
            ))}
            {movie.formats?.slice(0, 2).map((fmt) => (
              <span key={fmt} className="mini-tag">
                {fmt}
              </span>
            ))}
          </div>
        </div>
      </Link>

      <div className="movie-card-footer">
        <Link to={`/movies/${movie._id}/showtimes`} className="btn btn-primary btn-sm" style={{ width: "100%" }}>
          <Ticket size={14} aria-hidden="true" />
          Book Tickets
        </Link>
      </div>
    </article>
  );
};

export default MovieCard;
