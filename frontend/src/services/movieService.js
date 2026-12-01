import api from "./api";

export const movieService = {
  getMovies: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null && v !== "All")
    );
    const { data } = await api.get("/movies", { params: cleanParams });
    return data;
  },
  getMovieById: async (id) => {
    const { data } = await api.get(`/movies/${id}`);
    return data;
  },
};
