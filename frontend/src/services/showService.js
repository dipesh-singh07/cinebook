import api from "./api";

export const showService = {
  getShows: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null && v !== "All")
    );
    const { data } = await api.get("/shows", { params: cleanParams });
    return data;
  },
  getShowById: async (id) => {
    const { data } = await api.get(`/shows/${id}`);
    return data;
  },
};
