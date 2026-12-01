import api from "./api";

export const theatreService = {
  getTheatres: async (city) => {
    const params = city && city !== "All" ? { city } : {};
    const { data } = await api.get("/theatres", { params });
    return data;
  },
};
