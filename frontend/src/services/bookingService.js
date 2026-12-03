import api from "./api";

export const bookingService = {
  holdSeats: async ({ showId, seats }) => {
    const { data } = await api.post("/bookings/hold", { showId, seats });
    return data;
  },
  releaseHold: async (showId) => {
    const { data } = await api.delete(`/bookings/hold/${showId}`);
    return data;
  },
  createBooking: async ({ showId, seats, paymentMethod = "UPI" }) => {
    const { data } = await api.post("/bookings", { showId, seats, paymentMethod });
    return data;
  },
  cancelBooking: async (id, reason = "") => {
    const { data } = await api.post(`/bookings/${id}/cancel`, { reason });
    return data;
  },
  getMyBookings: async (status = "") => {
    const params = status && status !== "all" ? { status } : {};
    const { data } = await api.get("/bookings/my", { params });
    return data;
  },
  getBookingById: async (id) => {
    const { data } = await api.get(`/bookings/${id}`);
    return data;
  },
};
