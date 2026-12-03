import { useEffect, useId, useRef, useState } from "react";
import { CreditCard, Landmark, ShieldCheck, Smartphone, Timer, X } from "lucide-react";
import { formatDisplayTime } from "../hooks/useDates";

const PAYMENT_METHODS = [
  { id: "UPI", label: "UPI (GPay / PhonePe / BHIM)", icon: Smartphone },
  { id: "Card", label: "Credit / Debit Card", icon: CreditCard },
  { id: "NetBanking", label: "NetBanking", icon: Landmark },
];

const formatCountdown = (seconds) => {
  const safe = Math.max(0, seconds);
  const m = String(Math.floor(safe / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${m}:${s}`;
};

const CheckoutDialog = ({
  open,
  show,
  holdData,
  submitting,
  onConfirmPayment,
  onCancel,
  onExpired,
}) => {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [secondsLeft, setSecondsLeft] = useState(300);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open || !holdData?.holdExpiresAt) return undefined;

    const updateTimer = () => {
      const diffSec = Math.floor((new Date(holdData.holdExpiresAt).getTime() - Date.now()) / 1000);
      setSecondsLeft(diffSec);
      if (diffSec <= 0) {
        onExpired?.();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [open, holdData, onExpired]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) dialog.returnValue = "";
    if (open && !submitting) {
      onCancel?.();
    }
  };

  const movie = show?.movie || {};
  const theatre = show?.theatre || {};
  const breakdown = holdData?.priceBreakdown || { subtotal: 0, convenienceFee: 0, gst: 0 };
  const seats = holdData?.seats || [];

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog checkout-dialog"
      aria-labelledby={titleId}
      onClose={handleClose}
    >
      <div className="checkout-dialog-header">
        <div>
          <span className="badge badge-available" style={{ marginBottom: "0.4rem" }}>
            <Timer size={13} aria-hidden="true" />
            Seats Held • {formatCountdown(secondsLeft)}
          </span>
          <h1 id={titleId} style={{ fontSize: "1.3rem", fontWeight: 800 }}>
            Review & Pay
          </h1>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-label="Close checkout"
          onClick={handleClose}
          disabled={submitting}
        >
          <X size={18} />
        </button>
      </div>

      <div className="checkout-summary-box">
        <div style={{ fontWeight: 700, fontSize: "1.02rem" }}>{movie.title}</div>
        <div style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
          {theatre.name}, {theatre.city} • {show?.date} • {formatDisplayTime(show?.startTime)}
        </div>
        <div style={{ fontSize: "0.85rem", marginTop: "0.35rem" }}>
          <span style={{ color: "var(--muted)" }}>Seats ({seats.length}): </span>
          <strong>{seats.map((s) => s.seatNumber).join(", ")}</strong>
        </div>
      </div>

      <div className="checkout-breakdown">
        <div className="summary-line">
          <span style={{ color: "var(--muted)" }}>Tickets Subtotal ({seats.length})</span>
          <span>₹{breakdown.subtotal}</span>
        </div>
        <div className="summary-line">
          <span style={{ color: "var(--muted)" }}>Convenience Fee</span>
          <span>₹{breakdown.convenienceFee}</span>
        </div>
        <div className="summary-line">
          <span style={{ color: "var(--muted)" }}>GST (18% on fee)</span>
          <span>₹{breakdown.gst}</span>
        </div>
        <hr className="summary-divider" />
        <div className="summary-line">
          <span style={{ fontWeight: 700 }}>Total Payable</span>
          <span className="summary-total" style={{ color: "var(--available)" }}>
            ₹{holdData?.totalAmount || 0}
          </span>
        </div>
      </div>

      <div>
        <div className="field-label" style={{ marginBottom: "0.5rem" }}>
          Select Payment Method (Demo Simulation)
        </div>
        <div className="payment-methods" role="radiogroup" aria-label="Payment method">
          {PAYMENT_METHODS.map((method) => {
            const Icon = method.icon;
            const selected = paymentMethod === method.id;
            return (
              <button
                key={method.id}
                type="button"
                role="radio"
                aria-checked={selected}
                className={`payment-method-btn ${selected ? "active" : ""}`}
                onClick={() => setPaymentMethod(method.id)}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{method.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="modal-actions" style={{ marginTop: "0.25rem" }}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleClose}
          disabled={submitting}
        >
          Release Seats
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onConfirmPayment(paymentMethod)}
          disabled={submitting || secondsLeft <= 0}
          style={{ flex: 1 }}
        >
          <ShieldCheck size={17} aria-hidden="true" />
          {submitting ? "Confirming..." : `Pay ₹${holdData?.totalAmount || 0} & Confirm`}
        </button>
      </div>
    </dialog>
  );
};

export default CheckoutDialog;
