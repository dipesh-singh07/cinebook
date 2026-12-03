import { fireEvent, render, screen } from "@testing-library/react";
import SeatMap from "../components/SeatMap";
import TicketCard from "../components/TicketCard";

describe("SeatMap & TicketCard Components", () => {
  it("renders seat states accurately and only allows toggling claimable seats", () => {
    const onToggleSeat = vi.fn();
    const show = {
      seatCategories: [
        { name: "Recliner", price: 650 },
        { name: "Classic", price: 240 },
      ],
      seats: [
        { seatNumber: "A1", row: "A", number: 1, category: "Recliner", price: 650, status: "available" },
        { seatNumber: "A2", row: "A", number: 2, category: "Recliner", price: 650, status: "held", heldByMe: false },
        { seatNumber: "G1", row: "G", number: 1, category: "Classic", price: 240, status: "booked" },
      ],
    };

    render(
      <SeatMap
        show={show}
        selectedSeats={[{ seatNumber: "A1", category: "Recliner", price: 650 }]}
        onToggleSeat={onToggleSeat}
      />
    );

    const a1 = screen.getByRole("button", { name: /Seat A1, Recliner/i });
    const a2 = screen.getByRole("button", { name: /Seat A2, Recliner.*temporarily held/i });
    const g1 = screen.getByRole("button", { name: /Seat G1, Classic.*booked/i });

    expect(a1).toHaveAttribute("aria-pressed", "true");
    expect(a2).toBeDisabled();
    expect(g1).toBeDisabled();

    fireEvent.click(a1);
    fireEvent.click(a2);
    expect(onToggleSeat).toHaveBeenCalledTimes(1);
    expect(onToggleSeat).toHaveBeenCalledWith(expect.objectContaining({ seatNumber: "A1" }));
  });

  it("renders confirmed upcoming ticket with Cancel + View Pass, and hides Cancel when cancelled", () => {
    const futureDate = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
    const onCancel = vi.fn();
    const onViewPass = vi.fn();

    const baseBooking = {
      _id: "b1",
      bookingReference: "CB-20261205-ABCD1234",
      bookingStatus: "confirmed",
      totalAmount: 759,
      paymentMethod: "UPI",
      selectedSeats: [{ seatNumber: "C1", category: "Prime", price: 350 }],
      show: {
        date: futureDate,
        startTime: "19:30",
        format: "IMAX 2D",
        screenName: "Audi 1",
        movie: { title: "Dune: Part Two", poster: "" },
        theatre: { name: "PVR Ambience", city: "Delhi-NCR" },
      },
    };

    const { rerender } = render(
      <TicketCard booking={baseBooking} onCancel={onCancel} onViewPass={onViewPass} />
    );

    expect(screen.getByText("CONFIRMED")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cancel/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /View \/ Print Pass/i }));
    expect(onViewPass).toHaveBeenCalledTimes(1);

    rerender(
      <TicketCard
        booking={{ ...baseBooking, bookingStatus: "cancelled" }}
        onCancel={onCancel}
        onViewPass={onViewPass}
      />
    );

    expect(screen.getByText(/CANCELLED • REFUNDED/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cancel/i })).not.toBeInTheDocument();
  });
});
