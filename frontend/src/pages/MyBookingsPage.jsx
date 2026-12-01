import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { RefreshCw, Ticket } from "lucide-react";
import TicketCard from "../components/TicketCard";
import { getErrorMessage } from "../services/api";
import { bookingService } from "../services/bookingService";

const MyBookingsPage = () => {
  const location = useLocation();
  const newBookingId = location.state?.newBookingId;

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await bookingService.getMyBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to fetch your bookings."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  return (
    <div className="container" style={{ paddingTop: "2rem" }}>
      <div className="section-header">
        <div>
          <h1 className="section-title">My Bookings</h1>
          <p className="section-subtitle">
            Your confirmed movie tickets with scannable theatre entry QR codes
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadBookings}>
          <RefreshCw size={14} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="tickets-grid" aria-busy="true" aria-label="Loading bookings">
          {[1, 2].map((i) => (
            <div key={i} className="skeleton-box" style={{ height: 280, borderRadius: "var(--radius-xl)" }} />
          ))}
        </div>
      ) : error ? (
        <div className="state-card" role="alert">
          <h2>Failed to load bookings</h2>
          <p style={{ color: "var(--muted)" }}>{error}</p>
          <button type="button" className="btn btn-primary" onClick={loadBookings}>
            Retry
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="state-card">
          <Ticket size={40} color="var(--primary)" aria-hidden="true" />
          <h2>No tickets booked yet</h2>
          <p style={{ color: "var(--muted)" }}>
            Explore currently showing movies and reserve your favourite seats.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse Movies
          </Link>
        </div>
      ) : (
        <div className="tickets-grid">
          {bookings.map((booking) => (
            <TicketCard
              key={booking._id}
              booking={booking}
              highlight={booking._id === newBookingId}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyBookingsPage;
