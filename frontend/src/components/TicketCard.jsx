import { Calendar, Clock, MapPin, Ticket } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import ImageWithFallback from "./ImageWithFallback";
import { formatDisplayTime } from "../hooks/useDates";

const TicketCard = ({ booking, highlight = false }) => {
  const show = booking?.show || {};
  const movie = show?.movie || {};
  const theatre = show?.theatre || {};
  const seats = booking?.selectedSeats || [];

  const qrPayload = JSON.stringify({
    ref: booking.bookingReference,
    movie: movie.title,
    theatre: theatre.name,
    date: show.date,
    time: show.startTime,
    seats: seats.map((s) => s.seatNumber),
    total: booking.totalAmount,
  });

  return (
    <article
      className="ticket-card"
      style={
        highlight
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

        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
            <span className="badge badge-available">
              {booking.bookingStatus === "confirmed" ? "CONFIRMED" : booking.bookingStatus}
            </span>
            <span className="badge">{show.format || "2D"}</span>
          </div>

          <h2 style={{ fontSize: "1.2rem", fontWeight: 700 }}>{movie.title || "Movie"}</h2>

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
        <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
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
              fontSize: "1rem",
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
              color: "var(--available)",
              fontWeight: 700,
              fontSize: "1rem",
              marginTop: "0.2rem",
            }}
          >
            <Ticket size={15} aria-hidden="true" />
            Total Paid: ₹{booking.totalAmount}
          </div>
        </div>

        <div className="qr-box" aria-label={`QR code for booking ${booking.bookingReference}`}>
          <QRCodeSVG value={qrPayload} size={84} level="M" />
        </div>
      </div>
    </article>
  );
};

export default TicketCard;
