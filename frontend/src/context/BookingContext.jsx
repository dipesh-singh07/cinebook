import { createContext, useCallback, useContext, useMemo, useState } from "react";

export const SUPPORTED_CITIES = ["Delhi-NCR", "Mumbai", "Bengaluru"];
export const CONVENIENCE_FEE_PER_SEAT = 25;
export const GST_RATE = 0.18;

const BookingContext = createContext(null);

const getInitialCity = () => {
  try {
    const saved = localStorage.getItem("cinebook_city");
    if (saved && SUPPORTED_CITIES.includes(saved)) return saved;
  } catch {
    // ignore storage restrictions
  }
  return "Delhi-NCR";
};

export const calculateOrderTotals = (seats = []) => {
  const subtotal = seats.reduce((sum, s) => sum + (Number(s.price) || 0), 0);
  const convenienceFee = seats.length * CONVENIENCE_FEE_PER_SEAT;
  const gst = Math.round(convenienceFee * GST_RATE);
  const totalAmount = subtotal + convenienceFee + gst;
  return { subtotal, convenienceFee, gst, totalAmount };
};

export const BookingProvider = ({ children }) => {
  const [city, setCityState] = useState(getInitialCity);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedShow, setSelectedShow] = useState(null);
  const [activeShowId, setActiveShowId] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);

  const setCity = useCallback((nextCity) => {
    if (!SUPPORTED_CITIES.includes(nextCity)) return;
    setCityState(nextCity);
    try {
      localStorage.setItem("cinebook_city", nextCity);
    } catch {
      // ignore
    }
  }, []);

  const syncShowContext = useCallback((showId) => {
    setActiveShowId((prevId) => {
      if (prevId && prevId !== showId) {
        setSelectedSeats([]);
      }
      return showId;
    });
  }, []);

  const toggleSeat = useCallback((seat) => {
    if (!seat) return;
    const isClaimable = seat.status === "available" || (seat.status === "held" && seat.heldByMe);
    if (!isClaimable) return;

    setSelectedSeats((prev) => {
      const exists = prev.some((s) => s.seatNumber === seat.seatNumber);
      if (exists) {
        return prev.filter((s) => s.seatNumber !== seat.seatNumber);
      }
      if (prev.length >= 10) {
        return prev;
      }
      return [...prev, seat];
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedSeats([]);
  }, []);

  const totals = useMemo(() => calculateOrderTotals(selectedSeats), [selectedSeats]);

  return (
    <BookingContext.Provider
      value={{
        city,
        setCity,
        searchQuery,
        setSearchQuery,
        selectedShow,
        setSelectedShow,
        activeShowId,
        syncShowContext,
        selectedSeats,
        setSelectedSeats,
        toggleSeat,
        clearSelection,
        subtotal: totals.subtotal,
        convenienceFee: totals.convenienceFee,
        gst: totals.gst,
        totalAmount: totals.totalAmount,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => {
  const ctx = useContext(BookingContext);
  if (!ctx) {
    throw new Error("useBooking must be used inside BookingProvider");
  }
  return ctx;
};
