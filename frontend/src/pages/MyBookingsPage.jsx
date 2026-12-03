import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { RefreshCw, Ticket } from "lucide-react";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/ConfirmDialog";
import TicketCard from "../components/TicketCard";
import TicketPassDialog from "../components/TicketPassDialog";
import { getErrorMessage } from "../services/api";
import { bookingService } from "../services/bookingService";

const MyBookingsPage = () => {
  const location = useLocation();
  const newBookingId = location.state?.newBookingId;

  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [passBooking, setPassBooking] = useState(null);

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

  const filteredBookings = useMemo(() => {
    if (statusFilter === "all") return bookings;
    return bookings.filter((b) => b.bookingStatus === statusFilter);
  }, [bookings, statusFilter]);

  const counts = useMemo(
    () => ({
      all: bookings.length,
      confirmed: bookings.filter((b) => b.bookingStatus === "confirmed").length,
      cancelled: bookings.filter((b) => b.bookingStatus === "cancelled").length,
    }),
    [bookings]
  );

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await bookingService.cancelBooking(cancelTarget._id, "Cancelled by customer");
      setBookings((prev) =>
        prev.map((b) => (b._id === cancelTarget._id ? res.booking : b))
      );
      toast.success("Booking cancelled and seats released.");
      setCancelTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to cancel booking."));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2rem" }}>
      <div className="section-header">
        <div>
          <h1 className="section-title">My Bookings</h1>
          <p className="section-subtitle">
            Manage your confirmed passes, view QR tickets, or cancel upcoming bookings
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadBookings}>
          <RefreshCw size={14} aria-hidden="true" />
          Refresh
        </button>
      </div>

      <div className="tabs-bar" role="tablist" aria-label="Filter bookings by status">
        {[
          { key: "all", label: `All (${counts.all})` },
          { key: "confirmed", label: `Confirmed (${counts.confirmed})` },
          { key: "cancelled", label: `Cancelled (${counts.cancelled})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab.key}
            className="tab-btn"
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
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
      ) : filteredBookings.length === 0 ? (
        <div className="state-card">
          <Ticket size={40} color="var(--primary)" aria-hidden="true" />
          <h2>
            {statusFilter === "all" ? "No tickets booked yet" : `No ${statusFilter} bookings`}
          </h2>
          <p style={{ color: "var(--muted)" }}>
            {statusFilter === "all"
              ? "Explore currently showing movies and reserve your favourite seats."
              : "Switch tabs above to see your other bookings."}
          </p>
          {statusFilter === "all" && (
            <Link to="/" className="btn btn-primary">
              Browse Movies
            </Link>
          )}
        </div>
      ) : (
        <div className="tickets-grid">
          {filteredBookings.map((booking) => (
            <TicketCard
              key={booking._id}
              booking={booking}
              highlight={booking._id === newBookingId}
              onCancel={setCancelTarget}
              onViewPass={setPassBooking}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Movie Tickets?"
        message={`Cancel booking ${cancelTarget?.bookingReference || ""} for "${cancelTarget?.show?.movie?.title || ""}"? Seats (${cancelTarget?.selectedSeats?.map((s) => s.seatNumber).join(", ") || ""}) will be released immediately and ₹${cancelTarget?.totalAmount || 0} marked refunded.`}
        confirmLabel="Yes, Cancel Tickets"
        cancelLabel="Keep Tickets"
        destructive
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />

      <TicketPassDialog
        booking={passBooking}
        open={Boolean(passBooking)}
        onClose={() => setPassBooking(null)}
      />
    </div>
  );
};

export default MyBookingsPage;
