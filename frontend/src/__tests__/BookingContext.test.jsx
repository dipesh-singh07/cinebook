import { act, renderHook } from "@testing-library/react";
import { BookingProvider, calculateOrderTotals, useBooking } from "../context/BookingContext";

const wrapper = ({ children }) => <BookingProvider>{children}</BookingProvider>;

describe("BookingContext & Order Calculations", () => {
  it("computes subtotal, convenience fee, GST, and total correctly", () => {
    const totals = calculateOrderTotals([
      { seatNumber: "A1", price: 600 },
      { seatNumber: "A2", price: 600 },
    ]);
    expect(totals).toEqual({
      subtotal: 1200,
      convenienceFee: 50,
      gst: 9,
      totalAmount: 1259,
    });
  });

  it("clears selected seats when switching to a different showId", () => {
    const { result } = renderHook(() => useBooking(), { wrapper });

    act(() => {
      result.current.syncShowContext("show-1");
      result.current.toggleSeat({ seatNumber: "A1", category: "Recliner", price: 600, status: "available" });
    });
    expect(result.current.selectedSeats).toHaveLength(1);

    // Same show preserves selection
    act(() => {
      result.current.syncShowContext("show-1");
    });
    expect(result.current.selectedSeats).toHaveLength(1);

    // Different show clears selection
    act(() => {
      result.current.syncShowContext("show-2");
    });
    expect(result.current.selectedSeats).toHaveLength(0);
  });

  it("ignores booked or held-by-other seats and enforces 10-seat cap", () => {
    const { result } = renderHook(() => useBooking(), { wrapper });

    act(() => {
      result.current.toggleSeat({ seatNumber: "A1", status: "booked", price: 600 });
      result.current.toggleSeat({ seatNumber: "A2", status: "held", heldByMe: false, price: 600 });
      result.current.toggleSeat({ seatNumber: "A3", status: "held", heldByMe: true, price: 600 });
    });
    expect(result.current.selectedSeats.map((s) => s.seatNumber)).toEqual(["A3"]);

    act(() => {
      for (let i = 1; i <= 12; i += 1) {
        result.current.toggleSeat({ seatNumber: `C${i}`, status: "available", price: 350 });
      }
    });
    expect(result.current.selectedSeats).toHaveLength(10);
  });
});
