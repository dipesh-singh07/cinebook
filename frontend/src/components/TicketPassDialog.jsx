import { useEffect, useId, useRef } from "react";
import { Calendar, Clock, MapPin, Printer, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { formatDisplayTime } from "../hooks/useDates";

const TicketPassDialog = ({ booking, open, onClose }) => {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!booking) return null;

  const show = booking.show || {};
  const movie = show.movie || {};
  const theatre = show.theatre || {};
  const seats = booking.selectedSeats || [];
  const breakdown = booking.priceBreakdown;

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
    <dialog
      ref={dialogRef}
      className="modal-dialog ticket-pass-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <div className="checkout-dialog-header">
        <div>
          <span className="badge badge-primary" style={{ marginBottom: "0.35rem" }}>
            CineBook Digital Pass
          </span>
          <h1 id={titleId} style={{ fontSize: "1.25rem", fontWeight: 800 }}>
            {movie.title || "Movie Ticket"}
          </h1>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" aria-label="Close pass" onClick={onClose}>
          <X size={18} />
        </button>
      </div>

      <div className="pass-qr-stage">
        <div className="qr-box" style={{ padding: "0.85rem" }}>
          <QRCodeSVG value={qrPayload} size={148} level="M" />
        </div>
        <strong style={{ fontFamily: "monospace", fontSize: "1.1rem", letterSpacing: "0.06em" }}>
          {booking.bookingReference}
        </strong>
        <span className={`badge ${booking.bookingStatus === "cancelled" ? "badge-danger" : "badge-available"}`}>
          {booking.bookingStatus === "cancelled" ? "CANCELLED • REFUNDED" : "VALID FOR ENTRY"}
        </span>
      </div>

      <div className="checkout-breakdown">
        <div className="summary-line">
          <span style={{ color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <MapPin size={14} aria-hidden="true" />
            Theatre
          </span>
          <span style={{ fontWeight: 600, textAlign: "right" }}>
            {theatre.name} ({show.screenName || "Audi 1"})
          </span>
        </div>
        <div className="summary-line">
          <span style={{ color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Calendar size={14} aria-hidden="true" />
            Date &amp; Time
          </span>
          <span style={{ fontWeight: 600 }}>
            {show.date} • {formatDisplayTime(show.startTime)}
          </span>
        </div>
        <div className="summary-line">
          <span style={{ color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Clock size={14} aria-hidden="true" />
            Format &amp; Seats
          </span>
          <span style={{ fontWeight: 700 }}>
            {show.format} • {seats.map((s) => s.seatNumber).join(", ")}
          </span>
        </div>

        {breakdown && (
          <>
            <hr className="summary-divider" />
            <div className="summary-line">
              <span style={{ color: "var(--muted)" }}>Tickets Subtotal</span>
              <span>₹{breakdown.subtotal}</span>
            </div>
            <div className="summary-line">
              <span style={{ color: "var(--muted)" }}>Convenience Fee + GST</span>
              <span>₹{(breakdown.convenienceFee || 0) + (breakdown.gst || 0)}</span>
            </div>
          </>
        )}

        <hr className="summary-divider" />
        <div className="summary-line">
          <span style={{ fontWeight: 700 }}>Total {booking.bookingStatus === "cancelled" ? "Refunded" : "Paid"}</span>
          <strong style={{ fontSize: "1.1rem", color: "var(--available)" }}>₹{booking.totalAmount}</strong>
        </div>
      </div>

      <div className="modal-actions print-hide">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" />
          Print / Save PDF
        </button>
      </div>
    </dialog>
  );
};

export default TicketPassDialog;
