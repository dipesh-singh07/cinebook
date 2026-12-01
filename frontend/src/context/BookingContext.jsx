import { createContext, useCallback, useContext, useState } from "react";

export const SUPPORTED_CITIES = ["Delhi-NCR", "Mumbai", "Bengaluru"];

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

export const BookingProvider = ({ children }) => {
  const [city, setCityState] = useState(getInitialCity);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedShow, setSelectedShow] = useState(null);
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

  const toggleSeat = useCallback((seat) => {
    if (!seat || seat.status !== "available") return;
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

  const totalAmount = selectedSeats.reduce((sum, s) => sum + (Number(s.price) || 0), 0);

  return (
    <BookingContext.Provider
      value={{
        city,
        setCity,
        searchQuery,
        setSearchQuery,
        selectedShow,
        setSelectedShow,
        selectedSeats,
        setSelectedSeats,
        toggleSeat,
        clearSelection,
        totalAmount,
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
