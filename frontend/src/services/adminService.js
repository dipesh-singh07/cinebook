import api from "./api";

export const adminService = {
  getStats: async () => {
    const { data } = await api.get("/admin/stats");
    return data;
  },
  getBookings: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null && v !== "all")
    );
    const { data } = await api.get("/admin/bookings", { params: cleanParams });
    return data;
  },
  verifyTicketReference: async (reference) => {
    const { data } = await api.get(`/admin/bookings/verify/${encodeURIComponent(reference.trim())}`);
    return data;
  },
  createMovie: async (payload) => {
    const { data } = await api.post("/admin/movies", payload);
    return data;
  },
  updateMovie: async (id, payload) => {
    const { data } = await api.put(`/admin/movies/${id}`, payload);
    return data;
  },
  deleteMovie: async (id) => {
    const { data } = await api.delete(`/admin/movies/${id}`);
    return data;
  },
  createTheatre: async (payload) => {
    const { data } = await api.post("/admin/theatres", payload);
    return data;
  },
  updateTheatre: async (id, payload) => {
    const { data } = await api.put(`/admin/theatres/${id}`, payload);
    return data;
  },
  deleteTheatre: async (id) => {
    const { data } = await api.delete(`/admin/theatres/${id}`);
    return data;
  },
  createShow: async (payload) => {
    const { data } = await api.post("/admin/shows", payload);
    return data;
  },
  updateShow: async (id, payload) => {
    const { data } = await api.put(`/admin/shows/${id}`, payload);
    return data;
  },
  deleteShow: async (id) => {
    const { data } = await api.delete(`/admin/shows/${id}`);
    return data;
  },
};
