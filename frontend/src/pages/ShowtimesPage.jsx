import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarX2, MapPin } from "lucide-react";
import { ShowtimesSkeleton } from "../components/SkeletonLoader";
import { useBooking } from "../context/BookingContext";
import { formatDisplayTime, useUpcomingDates } from "../hooks/useDates";
import { getErrorMessage } from "../services/api";
import { movieService } from "../services/movieService";
import { showService } from "../services/showService";

const ShowtimesPage = () => {
  const { id: movieId } = useParams();
  const navigate = useNavigate();
  const { city, clearSelection, setSelectedShow } = useBooking();
  const upcomingDates = useUpcomingDates(7);

  const [selectedDate, setSelectedDate] = useState(upcomingDates[0]?.value || "");
  const [movie, setMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    movieService
      .getMovieById(movieId)
      .then((data) => {
        if (active) setMovie(data.movie);
      })
      .catch(() => {
        // handled by show fetch/empty UI
      });
    return () => {
      active = false;
    };
  }, [movieId]);

  const loadShows = useCallback(async () => {
    if (!selectedDate) return;
    setLoading(true);
    setError("");
    try {
      const data = await showService.getShows({
        movieId,
        city,
        date: selectedDate,
      });
      setShows(data.shows || []);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load showtimes."));
    } finally {
      setLoading(false);
    }
  }, [movieId, city, selectedDate]);

  useEffect(() => {
    loadShows();
  }, [loadShows]);

  const groupedByTheatre = useMemo(() => {
    const map = new Map();
    for (const show of shows) {
      const tId = show.theatre?._id;
      if (!tId) continue;
      if (!map.has(tId)) {
        map.set(tId, { theatre: show.theatre, shows: [] });
      }
      map.get(tId).shows.push(show);
    }
    return Array.from(map.values());
  }, [shows]);

  const handleSelectShow = (show) => {
    clearSelection();
    setSelectedShow(show);
    navigate(`/shows/${show._id}/seats`);
  };

  return (
    <div className="container" style={{ paddingTop: "1.75rem" }}>
      <Link to={`/movies/${movieId}`} className="btn btn-ghost btn-sm" style={{ paddingInline: 0 }}>
        <ArrowLeft size={15} aria-hidden="true" />
        Back to Movie Details
      </Link>

      <div className="section-header" style={{ marginTop: "0.75rem", marginBottom: "0.5rem" }}>
        <div>
          <h1 className="section-title">{movie ? movie.title : "Select Showtime"}</h1>
          <p className="section-subtitle">
            Showing theatres in <strong>{city}</strong> • Choose a date and showtime
          </p>
        </div>
        {movie && (
          <div className="chip-group">
            <span className="badge">{movie.certificate || "UA"}</span>
            {movie.genre?.slice(0, 3).map((g) => (
              <span key={g} className="badge">
                {g}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="date-strip cinematix-date-strip" role="group" aria-label="Select show date">
        {upcomingDates.map((d) => (
          <button
            key={d.value}
            type="button"
            className="date-pill cinematix-date-pill"
            aria-pressed={selectedDate === d.value}
            onClick={() => setSelectedDate(d.value)}
          >
            <span className="date-day">{d.dayShort}</span>
            <span className="date-num">{d.dateNum}</span>
            <span className="date-day">{d.monthShort}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <ShowtimesSkeleton />
      ) : error ? (
        <div className="state-card" role="alert">
          <h2>Could not fetch showtimes</h2>
          <p style={{ color: "var(--muted)" }}>{error}</p>
          <button type="button" className="btn btn-primary" onClick={loadShows}>
            Retry
          </button>
        </div>
      ) : groupedByTheatre.length === 0 ? (
        <div className="state-card">
          <CalendarX2 size={38} color="var(--muted)" aria-hidden="true" />
          <h2>No shows scheduled for this date</h2>
          <p style={{ color: "var(--muted)" }}>
            Try picking another day above or switching your city in the top navigation bar.
          </p>
        </div>
      ) : (
        <div className="theatre-list">
          {groupedByTheatre.map(({ theatre, shows: theatreShows }) => (
            <article key={theatre._id} className="theatre-card">
              <div>
                <h2 style={{ fontSize: "1.12rem", fontWeight: 700 }}>{theatre.name}</h2>
                <p
                  style={{
                    color: "var(--muted)",
                    fontSize: "0.84rem",
                    marginTop: "0.3rem",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.35rem",
                  }}
                >
                  <MapPin size={14} style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                  {theatre.address}
                </p>
                <div className="theatre-facilities">
                  {theatre.facilities?.slice(0, 4).map((f) => (
                    <span key={f} className="mini-tag">
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              <div className="showtime-grid">
                {theatreShows.map((show) => {
                  const isSoldOut = show.availableSeats <= 0;
                  const isLow = show.availableSeats > 0 && show.availableSeats <= 20;
                  return (
                    <button
                      key={show._id}
                      type="button"
                      disabled={isSoldOut}
                      className={`showtime-btn ${isSoldOut ? "sold-out" : isLow ? "low-seats" : ""}`}
                      onClick={() => handleSelectShow(show)}
                    >
                      <span className="showtime-time">{formatDisplayTime(show.startTime)}</span>
                      <span className="showtime-meta">
                        {show.format} • {show.language}
                      </span>
                      <span className="showtime-meta">
                        {isSoldOut ? "Sold Out" : `${show.availableSeats} seats left`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default ShowtimesPage;
