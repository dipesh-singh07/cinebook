import { Ban, Calendar, Clock, Expand, MapPin, Ticket } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import ImageWithFallback from "./ImageWithFallback";
import { formatDisplayTime } from "../hooks/useDates";

const isUpcomingShow = (show) => {
  if (!show?.date || !show?.startTime) return false;
  const [y, m, d] = show.date.split("-").map(Number);
  const [hh, mm] = show.startTime.split(":").map(Number);
  const showDate = new Date(y, m - 1, d, hh, mm, 0, 0);
  return showDate.getTime() > Date.now();
};

const TicketCard = ({ booking, highlight = false, onCancel, onViewPass }) => {
  const show = booking?.show || {};
  const movie = show?.movie || {};
  const theatre = show?.theatre || {};
  const seats = booking?.selectedSeats || [];
  const isCancelled = booking.bookingStatus === "cancelled";
  const canCancel = !isCancelled && isUpcomingShow(show);

  const qrPayload = JSON.stringify({
    ref: booking.bookingReference,
    status: booking.bookingStatus,
    movie: movie.title,
    theatre: theatre.name,
    date: show.date,
    time: show.startTime,
    seats: seats.map((s) => s.seatNumber),
    total: booking.totalAmount,
  });

  return (
    <article
      className={`ticket-card ${isCancelled ? "ticket-cancelled" : ""}`}
      style={
        highlight && !isCancelled
          ? {
              borderColor: "var(--available)",
              boxShadow: "0 0 0 2px rgba(46, 196, 182, 0.28), var(--shadow-md)",
            }
          : undefined
      }
    >
      <div className="ticket-top">
        <ImageWithFallback
          src={movie.poster}
          alt={`${movie.title || "Movie"} poster`}
          variant="poster"
          className="ticket-poster"
        />

        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
            <span className={`badge ${isCancelled ? "badge-danger" : "badge-available"}`}>
              {isCancelled ? "CANCELLED • REFUNDED" : "CONFIRMED"}
            </span>
            <span className="badge">{show.format || "2D"}</span>
          </div>

          <h2 style={{ fontSize: "1.18rem", fontWeight: 700 }}>{movie.title || "Movie"}</h2>

          <p
            style={{
              color: "var(--muted)",
              fontSize: "0.86rem",
              display: "flex",
              alignItems: "flex-start",
              gap: "0.35rem",
            }}
          >
            <MapPin size={15} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <span>
              {theatre.name}
              {theatre.city ? `, ${theatre.city}` : ""}
              {show.screenName ? ` • ${show.screenName}` : ""}
            </span>
          </p>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.85rem",
              fontSize: "0.85rem",
              color: "#e2e5f0",
              marginTop: "0.2rem",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
              <Calendar size={14} color="var(--primary)" aria-hidden="true" />
              {show.date}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
              <Clock size={14} color="var(--available)" aria-hidden="true" />
              {formatDisplayTime(show.startTime)}
            </span>
          </div>

          <div style={{ marginTop: "0.25rem", fontSize: "0.86rem" }}>
            <span style={{ color: "var(--muted)" }}>Seats ({seats.length}): </span>
            <strong>{seats.map((s) => s.seatNumber).join(", ")}</strong>
          </div>
        </div>
      </div>

      <div className="ticket-tear" aria-hidden="true" />

      <div className="ticket-bottom">
        <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem", minWidth: 0 }}>
          <span
            style={{
              fontSize: "0.74rem",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--muted)",
            }}
          >
            Booking Reference
          </span>
          <strong
            style={{
              fontFamily: "monospace",
              fontSize: "0.96rem",
              letterSpacing: "0.05em",
              color: "var(--text)",
            }}
          >
            {booking.bookingReference}
          </strong>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
              color: isCancelled ? "var(--muted)" : "var(--available)",
              fontWeight: 700,
              fontSize: "0.98rem",
              marginTop: "0.15rem",
            }}
          >
            <Ticket size={15} aria-hidden="true" />
            {isCancelled ? `Refunded: ₹${booking.totalAmount}` : `Total Paid: ₹${booking.totalAmount}`}
          </div>
          {booking.paymentMethod && (
            <span style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
              Paid via {booking.paymentMethod}
            </span>
          )}
        </div>

        <div className="qr-box" aria-label={`QR code for booking ${booking.bookingReference}`}>
          <QRCodeSVG value={qrPayload} size={84} level="M" />
        </div>
      </div>

      <div className="ticket-actions">
        {onViewPass && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ flex: 1 }}
            onClick={() => onViewPass(booking)}
          >
            <Expand size={14} aria-hidden="true" />
            View / Print Pass
          </button>
        )}
        {canCancel && onCancel && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(booking)}
          >
            <Ban size={14} aria-hidden="true" />
            Cancel
          </button>
        )}
      </div>
    </article>
  );
};

export default TicketCard;
