import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, MapPin, RefreshCw, ShieldCheck, Ticket } from "lucide-react";
import toast from "react-hot-toast";
import CheckoutDialog from "../components/CheckoutDialog";
import SeatMap from "../components/SeatMap";
import { useAuth } from "../context/AuthContext";
import { useBooking } from "../context/BookingContext";
import { formatDisplayTime } from "../hooks/useDates";
import { getErrorMessage } from "../services/api";
import { bookingService } from "../services/bookingService";
import { showService } from "../services/showService";

const SeatSelectionPage = () => {
  const { showId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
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
      setShow(data.show);
      setSelectedSeats((prev) =>
        prev.filter((sel) => {
          const fresh = data.show?.seats?.find((s) => s.seatNumber === sel.seatNumber);
          return (
            fresh &&
            (fresh.status === "available" || (fresh.status === "held" && fresh.heldByMe))
          );
        })
      );
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load show seat layout."));
    } finally {
      setLoading(false);
    }
  }, [showId, setSelectedSeats]);

  useEffect(() => {
    fetchShow();
  }, [fetchShow]);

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
    <div className="container seat-page-container" style={{ paddingTop: "1.5rem" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
        }}
      >
        <div>
          <Link
            to={`/movies/${movie._id}/showtimes`}
            className="btn btn-ghost btn-sm"
            style={{ paddingInline: 0 }}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Change Showtime
          </Link>
          <h1 className="section-title" style={{ marginTop: "0.35rem" }}>
            {movie.title}
          </h1>
          <p
            style={{
              color: "var(--muted)",
              fontSize: "0.9rem",
              display: "flex",
              flexWrap: "wrap",
              gap: "0.5rem 1rem",
              marginTop: "0.3rem",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
              <MapPin size={14} aria-hidden="true" />
              {theatre.name}, {theatre.city}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
              <Calendar size={14} aria-hidden="true" />
              {show.date}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
              <Clock size={14} aria-hidden="true" />
              {formatDisplayTime(show.startTime)} • {show.format} • {show.screenName}
            </span>
          </p>
        </div>

        <button type="button" className="btn btn-secondary btn-sm" onClick={fetchShow}>
          <RefreshCw size={14} aria-hidden="true" />
          Refresh Seats ({show.availableSeats} free)
        </button>
      </div>

      <div className="seat-layout">
        <SeatMap show={show} selectedSeats={selectedSeats} onToggleSeat={handleToggleSeat} />

        <aside className="booking-summary-card" aria-label="Booking summary">
          <h2 style={{ fontSize: "1.2rem", fontWeight: 700 }}>Booking Summary</h2>

          <div className="summary-line">
            <span style={{ color: "var(--muted)" }}>Theatre</span>
            <span style={{ fontWeight: 600, textAlign: "right" }}>{theatre.name}</span>
          </div>

          <div className="summary-line">
            <span style={{ color: "var(--muted)" }}>Showtime</span>
            <span style={{ fontWeight: 600 }}>
              {show.date} • {formatDisplayTime(show.startTime)}
            </span>
          </div>

          <hr className="summary-divider" />

          <div>
            <div className="summary-line" style={{ marginBottom: "0.6rem" }}>
              <span style={{ color: "var(--muted)" }}>
                Selected Seats ({selectedSeats.length}/10)
              </span>
              {selectedSeats.length > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={clearSelection}>
                  Clear
                </button>
              )}
            </div>

            {selectedSeats.length === 0 ? (
              <p style={{ color: "var(--muted)", fontSize: "0.86rem" }}>
                Tap available seats on the seating map to reserve them for 5 minutes during checkout.
              </p>
            ) : (
              <div className="selected-seat-pills">
                {selectedSeats.map((s) => (
                  <span key={s.seatNumber} className="selected-seat-pill">
                    {s.seatNumber} • {s.category} (₹{s.price})
                  </span>
                ))}
              </div>
            )}
          </div>

          {selectedSeats.length > 0 && (
            <>
              <hr className="summary-divider" />
              <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                <div className="summary-line">
                  <span style={{ color: "var(--muted)" }}>Tickets Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="summary-line">
                  <span style={{ color: "var(--muted)" }}>Convenience Fee</span>
                  <span>₹{convenienceFee}</span>
                </div>
                <div className="summary-line">
                  <span style={{ color: "var(--muted)" }}>GST (18%)</span>
                  <span>₹{gst}</span>
                </div>
              </div>
            </>
          )}

          <hr className="summary-divider" />

          <div className="summary-line">
            <span style={{ color: "var(--muted)" }}>Total Payable</span>
            <span className="summary-total">₹{totalAmount}</span>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={selectedSeats.length === 0 || holding}
            onClick={handleProceedToCheckout}
          >
            <Ticket size={18} aria-hidden="true" />
            {holding
              ? "Locking Seats..."
              : isAuthenticated
                ? `Proceed to Checkout${totalAmount > 0 ? ` • ₹${totalAmount}` : ""}`
                : "Sign In to Continue"}
          </button>

          <p
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
              fontSize: "0.78rem",
              color: "var(--muted)",
            }}
          >
            <ShieldCheck size={15} color="var(--available)" aria-hidden="true" />
            Protected by 5-minute atomic seat locking &amp; server-verified pricing.
          </p>
        </aside>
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
            className="btn btn-primary"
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
