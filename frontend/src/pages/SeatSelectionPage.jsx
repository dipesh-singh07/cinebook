import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, MapPin, RefreshCw, ShieldCheck, Ticket, X } from "lucide-react";
import toast from "react-hot-toast";
import CheckoutDialog from "../components/CheckoutDialog";
import ImageWithFallback from "../components/ImageWithFallback";
import SeatMap from "../components/SeatMap";
import { useAuth } from "../context/AuthContext";
import { useBooking } from "../context/BookingContext";
import { formatDisplayTime, useUpcomingDates } from "../hooks/useDates";
import { getErrorMessage } from "../services/api";
import { bookingService } from "../services/bookingService";
import { showService } from "../services/showService";

const SeatSelectionPage = () => {
  const { showId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const upcomingDates = useUpcomingDates(7);
  const {
    syncShowContext,
    selectedSeats,
    setSelectedSeats,
    toggleSeat,
    clearSelection,
    subtotal,
    convenienceFee,
    gst,
    totalAmount,
  } = useBooking();

  const [show, setShow] = useState(null);
  const [siblingShows, setSiblingShows] = useState([]);
  const [activeDate, setActiveDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [holding, setHolding] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [holdData, setHoldData] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    syncShowContext(showId);
  }, [showId, syncShowContext]);

  const fetchShow = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await showService.getShowById(showId);
      const loadedShow = data.show;
      setShow(loadedShow);
      setActiveDate(loadedShow?.date || "");

      setSelectedSeats((prev) =>
        prev.filter((sel) => {
          const fresh = loadedShow?.seats?.find((s) => s.seatNumber === sel.seatNumber);
          return (
            fresh &&
            (fresh.status === "available" || (fresh.status === "held" && fresh.heldByMe))
          );
        })
      );

      if (loadedShow?.movie?._id && loadedShow?.theatre?.city) {
        showService
          .getShows({
            movieId: loadedShow.movie._id,
            city: loadedShow.theatre.city,
            date: loadedShow.date,
          })
          .then((res) => setSiblingShows(res.shows || []))
          .catch(() => {});
      }
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load show seat layout."));
    } finally {
      setLoading(false);
    }
  }, [showId, setSelectedSeats]);

  useEffect(() => {
    fetchShow();
  }, [fetchShow]);

  const handleDateSwitch = async (nextDate) => {
    setActiveDate(nextDate);
    if (!show?.movie?._id) return;
    try {
      const res = await showService.getShows({
        movieId: show.movie._id,
        city: show.theatre?.city,
        date: nextDate,
      });
      const list = res.shows || [];
      setSiblingShows(list);
      if (list.length > 0 && list[0]._id !== showId) {
        navigate(`/shows/${list[0]._id}/seats`);
      } else if (list.length === 0) {
        toast("No shows scheduled on that date for this city.");
      }
    } catch {
      toast.error("Could not load shows for that date.");
    }
  };

  const theatreShows = useMemo(() => {
    if (!show?.theatre?._id) return siblingShows;
    const sameTheatre = siblingShows.filter((s) => s.theatre?._id === show.theatre._id);
    return sameTheatre.length > 0 ? sameTheatre : siblingShows;
  }, [siblingShows, show]);

  const handleToggleSeat = (seat) => {
    const alreadySelected = selectedSeats.some((s) => s.seatNumber === seat.seatNumber);
    if (!alreadySelected && selectedSeats.length >= 10) {
      toast.error("You can book up to 10 seats per transaction.");
      return;
    }
    toggleSeat(seat);
  };

  const handleProceedToCheckout = async () => {
    if (selectedSeats.length === 0) {
      toast.error("Please select at least one available seat.");
      return;
    }

    if (!isAuthenticated) {
      toast("Please sign in to complete your booking.");
      navigate("/login", { state: { from: location } });
      return;
    }

    setHolding(true);
    try {
      const data = await bookingService.holdSeats({
        showId,
        seats: selectedSeats.map((s) => s.seatNumber),
      });
      setHoldData(data.hold);
      setCheckoutOpen(true);
    } catch (err) {
      const status = err?.response?.status;
      toast.error(getErrorMessage(err, "Unable to hold selected seats."));
      if (status === 409) {
        await fetchShow();
      }
    } finally {
      setHolding(false);
    }
  };

  const handleCancelCheckout = async () => {
    setCheckoutOpen(false);
    setHoldData(null);
    try {
      await bookingService.releaseHold(showId);
      await fetchShow();
    } catch {
      // non-fatal
    }
  };

  const handleHoldExpired = useCallback(async () => {
    setCheckoutOpen(false);
    setHoldData(null);
    toast.error("Your 5-minute seat hold expired. Please select seats again.");
    await fetchShow();
  }, [fetchShow]);

  const handleConfirmPayment = async (paymentMethod) => {
    setSubmitting(true);
    try {
      const data = await bookingService.createBooking({
        showId,
        seats: selectedSeats.map((s) => s.seatNumber),
        paymentMethod,
      });
      setCheckoutOpen(false);
      setHoldData(null);
      clearSelection();
      toast.success(`Booking confirmed! Reference: ${data.booking.bookingReference}`);
      navigate("/my-bookings", { state: { newBookingId: data.booking._id } });
    } catch (err) {
      const status = err?.response?.status;
      toast.error(getErrorMessage(err, "Booking failed. Please try again."));
      if (status === 409) {
        setCheckoutOpen(false);
        setHoldData(null);
        await fetchShow();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: "2rem" }}>
        <div className="skeleton-box" style={{ height: 520, borderRadius: "var(--radius-xl)" }} />
      </div>
    );
  }

  if (error || !show) {
    return (
      <div className="container" style={{ paddingTop: "3rem" }}>
        <div className="state-card" role="alert">
          <h1>Show Unavailable</h1>
          <p style={{ color: "var(--muted)" }}>{error || "Show not found."}</p>
          <button type="button" className="btn btn-primary" onClick={fetchShow}>
            <RefreshCw size={16} aria-hidden="true" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const movie = show.movie || {};
  const theatre = show.theatre || {};

  return (
    <div className="container seat-page-container" style={{ paddingTop: "1.25rem" }}>
      {/* Top Bar + 7-Day Date Strip (Cinematix Style) */}
      <div className="cinematix-topbar">
        <Link
          to={`/movies/${movie._id}/showtimes`}
          className="btn btn-secondary btn-sm"
          style={{ borderRadius: "var(--radius-pill)" }}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          All Showtimes
        </Link>
        <span className="badge">
          <MapPin size={12} aria-hidden="true" />
          {theatre.name}, {theatre.city} • {show.screenName}
        </span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={fetchShow}>
          <RefreshCw size={14} aria-hidden="true" />
          {show.availableSeats} seats free
        </button>
      </div>

      <div className="date-strip cinematix-date-strip" role="group" aria-label="Switch show date">
        {upcomingDates.map((d) => (
          <button
            key={d.value}
            type="button"
            className="date-pill cinematix-date-pill"
            aria-pressed={(activeDate || show.date) === d.value}
            onClick={() => handleDateSwitch(d.value)}
          >
            <span className="date-day">{d.dayShort}</span>
            <span className="date-num">{d.dateNum}</span>
            <span className="date-day">{d.monthShort}</span>
          </button>
        ))}
      </div>

      {/* Cinematix Split-Pane Workspace */}
      <div className="cinematix-split">
        {/* Left Pane: Movie Info, Showtime Pills, Selected Ticket Chips, Checkout CTA */}
        <aside className="cinematix-left" aria-label="Show and ticket summary">
          <div className="cinematix-movie-head">
            <ImageWithFallback
              src={movie.poster}
              alt={`${movie.title} poster`}
              variant="poster"
              className="cinematix-poster"
            />
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem", minWidth: 0 }}>
              <h1 style={{ fontSize: "clamp(1.35rem, 2.2vw, 1.75rem)", fontWeight: 800 }}>
                {movie.title}
              </h1>
              <p style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
                {show.date} • {movie.duration ? `${Math.floor(movie.duration / 60)}h ${movie.duration % 60}m` : ""} • {show.language}
              </p>

              <div className="cinematix-scores">
                <div>
                  <span className="score-label">Rating</span>
                  <strong className="score-val">{Number(movie.rating || 8).toFixed(1)}/10</strong>
                </div>
                <div>
                  <span className="score-label">Rated</span>
                  <strong className="score-val">{movie.certificate || "UA"}</strong>
                </div>
                <div>
                  <span className="score-label">Format</span>
                  <strong className="score-val">{show.format}</strong>
                </div>
              </div>
            </div>
          </div>

          <hr className="summary-divider" />

          {/* Showtime Switcher */}
          <div>
            <div className="summary-line" style={{ marginBottom: "0.65rem" }}>
              <span style={{ color: "var(--muted)", fontSize: "0.84rem", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Clock size={14} aria-hidden="true" />
                Selected Time
              </span>
              <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{theatre.name}</span>
            </div>
            <div className="cinematix-time-grid">
              {(theatreShows.length > 0 ? theatreShows : [show]).map((s) => {
                const isActive = s._id === show._id;
                return (
                  <button
                    key={s._id}
                    type="button"
                    aria-pressed={isActive}
                    className={`cinematix-time-pill ${isActive ? "active" : ""}`}
                    onClick={() => !isActive && navigate(`/shows/${s._id}/seats`)}
                  >
                    {formatDisplayTime(s.startTime)}
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="summary-divider" />

          {/* Selected Ticket Chips */}
          <div>
            <div className="summary-line" style={{ marginBottom: "0.65rem" }}>
              <span style={{ color: "var(--muted)", fontSize: "0.84rem", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Ticket size={14} aria-hidden="true" />
                Selected Tickets ({selectedSeats.length}/10)
              </span>
              {selectedSeats.length > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={clearSelection}>
                  Clear
                </button>
              )}
            </div>

            {selectedSeats.length === 0 ? (
              <p style={{ color: "var(--muted)", fontSize: "0.86rem" }}>
                Select seats on the theatre map to hold them for 5 minutes during checkout.
              </p>
            ) : (
              <div className="ticket-chip-grid">
                {selectedSeats.map((s) => (
                  <div key={s.seatNumber} className="ticket-chip">
                    <div className="ticket-chip-info">
                      <strong>{s.row || s.seatNumber.charAt(0)}</strong>
                      <span className="ticket-chip-sub">row</span>
                      <strong style={{ marginLeft: 4 }}>
                        {String(s.number || s.seatNumber.slice(1)).padStart(2, "0")}
                      </strong>
                      <span className="ticket-chip-sub">seat</span>
                    </div>
                    <span className="ticket-chip-price">₹{s.price}</span>
                    <button
                      type="button"
                      className="ticket-chip-remove"
                      aria-label={`Remove seat ${s.seatNumber}`}
                      onClick={() => toggleSeat(s)}
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedSeats.length > 0 && (
            <div className="checkout-breakdown" style={{ padding: "0.75rem 0.9rem" }}>
              <div className="summary-line" style={{ fontSize: "0.82rem" }}>
                <span style={{ color: "var(--muted)" }}>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              <div className="summary-line" style={{ fontSize: "0.82rem" }}>
                <span style={{ color: "var(--muted)" }}>Convenience Fee + GST (18%)</span>
                <span>₹{convenienceFee + gst}</span>
              </div>
            </div>
          )}

          <div className="cinematix-footer-cta">
            <div>
              <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>Total Payable</div>
              <div className="summary-total" style={{ fontSize: "1.45rem" }}>
                ₹{totalAmount}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-blue"
              disabled={selectedSeats.length === 0 || holding}
              onClick={handleProceedToCheckout}
            >
              {holding
                ? "Locking..."
                : isAuthenticated
                  ? "Proceed to Checkout"
                  : "Sign In to Buy"}
            </button>
          </div>

          <p
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
              fontSize: "0.76rem",
              color: "var(--muted)",
            }}
          >
            <ShieldCheck size={14} color="var(--available)" aria-hidden="true" />
            Protected by 5-minute atomic MongoDB seat locking &amp; server-verified pricing.
          </p>
        </aside>

        {/* Right Pane: Curved Screen & Seat Map */}
        <SeatMap show={show} selectedSeats={selectedSeats} onToggleSeat={handleToggleSeat} />
      </div>

      {selectedSeats.length > 0 && (
        <div className="mobile-checkout-bar">
          <div>
            <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>
              {selectedSeats.length} {selectedSeats.length === 1 ? "Seat" : "Seats"}:{" "}
              {selectedSeats.map((s) => s.seatNumber).join(", ")}
            </div>
            <div style={{ fontWeight: 800, fontSize: "1.1rem" }}>₹{totalAmount}</div>
          </div>
          <button
            type="button"
            className="btn btn-blue"
            disabled={holding}
            onClick={handleProceedToCheckout}
          >
            {holding ? "Locking..." : isAuthenticated ? "Checkout" : "Sign In"}
          </button>
        </div>
      )}

      <CheckoutDialog
        open={checkoutOpen}
        show={show}
        holdData={holdData}
        submitting={submitting}
        onConfirmPayment={handleConfirmPayment}
        onCancel={handleCancelCheckout}
        onExpired={handleHoldExpired}
      />
    </div>
  );
};

export default SeatSelectionPage;
