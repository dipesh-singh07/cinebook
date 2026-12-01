import api from "./api";

export const bookingService = {
  createBooking: async ({ showId, seats }) => {
    const { data } = await api.post("/bookings", { showId, seats });
    return data;
  },
  getMyBookings: async () => {
    const { data } = await api.get("/bookings/my");
    return data;
  },
  getBookingById: async (id) => {
    const { data } = await api.get(`/bookings/${id}`);
    return data;
  },
};
