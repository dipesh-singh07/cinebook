import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Film,
  Pencil,
  Plus,
  QrCode,
  Search,
  TicketCheck,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/ConfirmDialog";
import { SUPPORTED_CITIES } from "../context/BookingContext";
import { formatDateYMD, formatDisplayTime } from "../hooks/useDates";
import { adminService } from "../services/adminService";
import { getErrorMessage } from "../services/api";
import { movieService } from "../services/movieService";
import { showService } from "../services/showService";
import { theatreService } from "../services/theatreService";

const INITIAL_MOVIE_FORM = {
  title: "",
  description: "",
  poster: "",
  backdrop: "",
  genre: "Action, Thriller",
  language: "English, Hindi",
  formats: "2D, IMAX 2D",
  duration: "145",
  releaseDate: formatDateYMD(new Date()),
  rating: "8.4",
  certificate: "UA",
  featured: false,
};

const INITIAL_THEATRE_FORM = {
  name: "",
  address: "",
  city: "Delhi-NCR",
  facilities: "Dolby Atmos, Recliner Seats, F&B Counter",
};

const INITIAL_SHOW_FORM = {
  movie: "",
  theatre: "",
  date: formatDateYMD(new Date()),
  startTime: "19:30",
  format: "2D",
  language: "English",
  screenName: "Audi 1",
  reclinerPrice: "650",
  primePrice: "380",
  classicPrice: "240",
};

const SHOWS_PAGE_SIZE = 20;

const AdminDashboardPage = () => {
  const [activeTab, setActiveTab] = useState("movies");
  const [stats, setStats] = useState({
    moviesCount: 0,
    theatresCount: 0,
    showsCount: 0,
    bookingsCount: 0,
    totalRevenue: 0,
  });
  const [movies, setMovies] = useState([]);
  const [theatres, setTheatres] = useState([]);
  const [shows, setShows] = useState([]);
  const [showFilterCity, setShowFilterCity] = useState("All");
  const [showPage, setShowPage] = useState(1);

  const [bookings, setBookings] = useState([]);
  const [bookingStatusFilter, setBookingStatusFilter] = useState("all");
  const [verifyRef, setVerifyRef] = useState("");
  const [verifiedBooking, setVerifiedBooking] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [editingMovieId, setEditingMovieId] = useState(null);
  const [movieForm, setMovieForm] = useState(INITIAL_MOVIE_FORM);

  const [editingTheatreId, setEditingTheatreId] = useState(null);
  const [theatreForm, setTheatreForm] = useState(INITIAL_THEATRE_FORM);

  const [editingShowId, setEditingShowId] = useState(null);
  const [showForm, setShowForm] = useState(INITIAL_SHOW_FORM);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, moviesRes, theatresRes, showsRes, bookingsRes] = await Promise.all([
        adminService.getStats(),
        movieService.getMovies({ limit: 50 }),
        theatreService.getTheatres(),
        showService.getShows({ includePast: "true" }),
        adminService.getBookings({ status: bookingStatusFilter, limit: 25 }),
      ]);
      setStats(statsRes.stats || {});
      const movieList = moviesRes.movies || [];
      const theatreList = theatresRes.theatres || [];
      setMovies(movieList);
      setTheatres(theatreList);
      setShows(showsRes.shows || []);
      setBookings(bookingsRes.bookings || []);

      setShowForm((prev) => ({
        ...prev,
        movie: prev.movie || movieList[0]?._id || "",
        theatre: prev.theatre || theatreList[0]?._id || "",
      }));
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load admin workspace."));
    } finally {
      setLoading(false);
    }
  }, [bookingStatusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredShows = useMemo(() => {
    if (showFilterCity === "All") return shows;
    return shows.filter((s) => s.theatre?.city === showFilterCity);
  }, [shows, showFilterCity]);

  const totalShowPages = Math.max(1, Math.ceil(filteredShows.length / SHOWS_PAGE_SIZE));
  const paginatedShows = filteredShows.slice(
    (showPage - 1) * SHOWS_PAGE_SIZE,
    showPage * SHOWS_PAGE_SIZE
  );

  // --- MOVIE HANDLERS ---
  const handleMovieSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...movieForm,
        duration: Number(movieForm.duration),
        rating: Number(movieForm.rating),
      };
      if (editingMovieId) {
        await adminService.updateMovie(editingMovieId, payload);
        toast.success("Movie updated");
      } else {
        await adminService.createMovie(payload);
        toast.success("Movie created");
      }
      setEditingMovieId(null);
      setMovieForm(INITIAL_MOVIE_FORM);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save movie."));
    } finally {
      setSubmitting(false);
    }
  };

  const startEditMovie = (m) => {
    setEditingMovieId(m._id);
    setMovieForm({
      title: m.title || "",
      description: m.description || "",
      poster: m.poster || "",
      backdrop: m.backdrop || "",
      genre: (m.genre || []).join(", "),
      language: (m.language || []).join(", "),
      formats: (m.formats || []).join(", "),
      duration: String(m.duration || 120),
      releaseDate: m.releaseDate ? formatDateYMD(new Date(m.releaseDate)) : formatDateYMD(new Date()),
      rating: String(m.rating || 8.0),
      certificate: m.certificate || "UA",
      featured: Boolean(m.featured),
    });
  };

  // --- THEATRE HANDLERS ---
  const handleTheatreSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingTheatreId) {
        await adminService.updateTheatre(editingTheatreId, theatreForm);
        toast.success("Theatre updated");
      } else {
        await adminService.createTheatre(theatreForm);
        toast.success("Theatre created");
      }
      setEditingTheatreId(null);
      setTheatreForm(INITIAL_THEATRE_FORM);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save theatre."));
    } finally {
      setSubmitting(false);
    }
  };

  const startEditTheatre = (t) => {
    setEditingTheatreId(t._id);
    setTheatreForm({
      name: t.name || "",
      address: t.address || "",
      city: t.city || "Delhi-NCR",
      facilities: (t.facilities || []).join(", "),
    });
  };

  // --- SHOW HANDLERS ---
  const handleShowSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        movie: showForm.movie,
        theatre: showForm.theatre,
        date: showForm.date,
        startTime: showForm.startTime,
        format: showForm.format,
        language: showForm.language,
        screenName: showForm.screenName,
        pricing: {
          Recliner: Number(showForm.reclinerPrice),
          Prime: Number(showForm.primePrice),
          Classic: Number(showForm.classicPrice),
        },
      };
      if (editingShowId) {
        await adminService.updateShow(editingShowId, payload);
        toast.success("Show updated");
      } else {
        await adminService.createShow(payload);
        toast.success("Show scheduled");
      }
      setEditingShowId(null);
      setShowForm((prev) => ({
        ...INITIAL_SHOW_FORM,
        movie: movies[0]?._id || prev.movie,
        theatre: theatres[0]?._id || prev.theatre,
      }));
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save show."));
    } finally {
      setSubmitting(false);
    }
  };

  const startEditShow = (s) => {
    setEditingShowId(s._id);
    setShowForm({
      movie: s.movie?._id || s.movie || "",
      theatre: s.theatre?._id || s.theatre || "",
      date: s.date || formatDateYMD(new Date()),
      startTime: s.startTime || "19:30",
      format: s.format || "2D",
      language: s.language || "English",
      screenName: s.screenName || "Audi 1",
      reclinerPrice: String(s.pricing?.Recliner || 650),
      primePrice: String(s.pricing?.Prime || 380),
      classicPrice: String(s.pricing?.Classic || 240),
    });
  };

  const handleVerifyReference = async (e) => {
    e.preventDefault();
    if (!verifyRef.trim()) return;
    setVerifying(true);
    setVerifiedBooking(null);
    try {
      const data = await adminService.verifyTicketReference(verifyRef);
      setVerifiedBooking(data.booking);
      toast.success("Ticket reference located");
    } catch (err) {
      toast.error(getErrorMessage(err, "Reference not found."));
    } finally {
      setVerifying(false);
    }
  };

  // --- DELETE CONFIRMATION ---
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "movie") await adminService.deleteMovie(deleteTarget.id);
      if (deleteTarget.type === "theatre") await adminService.deleteTheatre(deleteTarget.id);
      if (deleteTarget.type === "show") await adminService.deleteShow(deleteTarget.id);
      toast.success(`${deleteTarget.type} deleted`);
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Delete failed."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2rem" }}>
      <div className="section-header">
        <div>
          <h1 className="section-title">Admin Studio</h1>
          <p className="section-subtitle">
            Manage movies, theatres, schedules, and verify customer bookings across all cities
          </p>
        </div>
      </div>

      <section className="admin-stats" aria-label="Platform statistics">
        <div className="stat-card">
          <div style={{ color: "var(--muted)", fontSize: "0.84rem" }}>Total Movies</div>
          <div className="stat-value">{stats.moviesCount ?? movies.length}</div>
        </div>
        <div className="stat-card">
          <div style={{ color: "var(--muted)", fontSize: "0.84rem" }}>Active Theatres</div>
          <div className="stat-value">{stats.theatresCount ?? theatres.length}</div>
        </div>
        <div className="stat-card">
          <div style={{ color: "var(--muted)", fontSize: "0.84rem" }}>Scheduled Shows</div>
          <div className="stat-value">{stats.showsCount ?? shows.length}</div>
        </div>
        <div className="stat-card">
          <div style={{ color: "var(--muted)", fontSize: "0.84rem" }}>Confirmed Bookings</div>
          <div className="stat-value" style={{ color: "var(--available)" }}>
            {stats.bookingsCount ?? 0}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ color: "var(--muted)", fontSize: "0.84rem" }}>Confirmed Revenue</div>
          <div className="stat-value" style={{ color: "var(--primary)" }}>
            ₹{(stats.totalRevenue ?? 0).toLocaleString("en-IN")}
          </div>
        </div>
      </section>

      <div className="tabs-bar" role="tablist" aria-label="Admin sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "movies"}
          className="tab-btn"
          onClick={() => setActiveTab("movies")}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
            <Film size={16} aria-hidden="true" />
            Movies ({movies.length})
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "theatres"}
          className="tab-btn"
          onClick={() => setActiveTab("theatres")}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
            <Building2 size={16} aria-hidden="true" />
            Theatres ({theatres.length})
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "shows"}
          className="tab-btn"
          onClick={() => setActiveTab("shows")}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
            <CalendarClock size={16} aria-hidden="true" />
            Shows ({shows.length})
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "bookings"}
          className="tab-btn"
          onClick={() => setActiveTab("bookings")}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
            <TicketCheck size={16} aria-hidden="true" />
            Bookings &amp; Verify
          </span>
        </button>
      </div>

      {loading ? (
        <div className="skeleton-box" style={{ height: 340 }} />
      ) : activeTab === "movies" ? (
        <div className="admin-grid">
          <form className="panel-card form-stack" style={{ marginTop: 0 }} onSubmit={handleMovieSubmit}>
            <h2 style={{ fontSize: "1.15rem" }}>
              {editingMovieId ? "Edit Movie" : "Add New Movie"}
            </h2>
            <div className="field-group">
              <label htmlFor="m-title" className="field-label">Title</label>
              <input id="m-title" required value={movieForm.title} onChange={(e) => setMovieForm({ ...movieForm, title: e.target.value })} />
            </div>
            <div className="field-group">
              <label htmlFor="m-desc" className="field-label">Synopsis</label>
              <textarea id="m-desc" rows={3} required value={movieForm.description} onChange={(e) => setMovieForm({ ...movieForm, description: e.target.value })} />
            </div>
            <div className="field-group">
              <label htmlFor="m-poster" className="field-label">Poster URL</label>
              <input id="m-poster" type="url" required value={movieForm.poster} onChange={(e) => setMovieForm({ ...movieForm, poster: e.target.value })} />
            </div>
            <div className="field-group">
              <label htmlFor="m-backdrop" className="field-label">Backdrop URL</label>
              <input id="m-backdrop" type="url" required value={movieForm.backdrop} onChange={(e) => setMovieForm({ ...movieForm, backdrop: e.target.value })} />
            </div>
            <div className="field-group">
              <label htmlFor="m-genre" className="field-label">Genres (comma separated)</label>
              <input id="m-genre" required value={movieForm.genre} onChange={(e) => setMovieForm({ ...movieForm, genre: e.target.value })} />
            </div>
            <div className="field-group">
              <label htmlFor="m-lang" className="field-label">Languages (comma separated)</label>
              <input id="m-lang" required value={movieForm.language} onChange={(e) => setMovieForm({ ...movieForm, language: e.target.value })} />
            </div>
            <div className="field-group">
              <label htmlFor="m-fmt" className="field-label">Formats (comma separated)</label>
              <input id="m-fmt" required value={movieForm.formats} onChange={(e) => setMovieForm({ ...movieForm, formats: e.target.value })} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div className="field-group">
                <label htmlFor="m-dur" className="field-label">Duration (min)</label>
                <input id="m-dur" type="number" min={30} max={420} required value={movieForm.duration} onChange={(e) => setMovieForm({ ...movieForm, duration: e.target.value })} />
              </div>
              <div className="field-group">
                <label htmlFor="m-rating" className="field-label">Rating (0–10)</label>
                <input id="m-rating" type="number" step="0.1" min={0} max={10} required value={movieForm.rating} onChange={(e) => setMovieForm({ ...movieForm, rating: e.target.value })} />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div className="field-group">
                <label htmlFor="m-rel" className="field-label">Release Date</label>
                <input id="m-rel" type="date" required value={movieForm.releaseDate} onChange={(e) => setMovieForm({ ...movieForm, releaseDate: e.target.value })} />
              </div>
              <div className="field-group">
                <label htmlFor="m-cert" className="field-label">Certificate</label>
                <select id="m-cert" value={movieForm.certificate} onChange={(e) => setMovieForm({ ...movieForm, certificate: e.target.value })}>
                  <option value="U">U</option>
                  <option value="UA">UA</option>
                  <option value="A">A</option>
                  <option value="S">S</option>
                </select>
              </div>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.9rem" }}>
              <input type="checkbox" style={{ minHeight: "auto" }} checked={movieForm.featured} onChange={(e) => setMovieForm({ ...movieForm, featured: e.target.checked })} />
              Featured in Hero Carousel
            </label>
            <div style={{ display: "flex", gap: "0.65rem" }}>
              <button type="submit" className="btn btn-primary" disabled={submitting} style={{ flex: 1 }}>
                <Plus size={16} aria-hidden="true" />
                {submitting ? "Saving..." : editingMovieId ? "Update Movie" : "Create Movie"}
              </button>
              {editingMovieId && (
                <button type="button" className="btn btn-secondary" onClick={() => { setEditingMovieId(null); setMovieForm(INITIAL_MOVIE_FORM); }}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Title</th>
                  <th scope="col">Genres</th>
                  <th scope="col">Rating</th>
                  <th scope="col">Duration</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {movies.map((m) => (
                  <tr key={m._id}>
                    <td><strong>{m.title}</strong></td>
                    <td style={{ color: "var(--muted)" }}>{m.genre?.join(", ")}</td>
                    <td>{Number(m.rating).toFixed(1)}</td>
                    <td>{m.duration}m</td>
                    <td>
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button type="button" className="btn btn-secondary btn-sm" aria-label={`Edit ${m.title}`} onClick={() => startEditMovie(m)}>
                          <Pencil size={14} />
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" aria-label={`Delete ${m.title}`} onClick={() => setDeleteTarget({ type: "movie", id: m._id, name: m.title })}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === "theatres" ? (
        <div className="admin-grid">
          <form className="panel-card form-stack" style={{ marginTop: 0 }} onSubmit={handleTheatreSubmit}>
            <h2 style={{ fontSize: "1.15rem" }}>
              {editingTheatreId ? "Edit Theatre" : "Add New Theatre"}
            </h2>
            <div className="field-group">
              <label htmlFor="t-name" className="field-label">Theatre Name</label>
              <input id="t-name" required value={theatreForm.name} onChange={(e) => setTheatreForm({ ...theatreForm, name: e.target.value })} />
            </div>
            <div className="field-group">
              <label htmlFor="t-city" className="field-label">City</label>
              <select id="t-city" value={theatreForm.city} onChange={(e) => setTheatreForm({ ...theatreForm, city: e.target.value })}>
                {SUPPORTED_CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="t-addr" className="field-label">Address</label>
              <textarea id="t-addr" rows={2} required value={theatreForm.address} onChange={(e) => setTheatreForm({ ...theatreForm, address: e.target.value })} />
            </div>
            <div className="field-group">
              <label htmlFor="t-fac" className="field-label">Facilities (comma separated)</label>
              <input id="t-fac" value={theatreForm.facilities} onChange={(e) => setTheatreForm({ ...theatreForm, facilities: e.target.value })} />
            </div>
            <div style={{ display: "flex", gap: "0.65rem" }}>
              <button type="submit" className="btn btn-primary" disabled={submitting} style={{ flex: 1 }}>
                <Plus size={16} aria-hidden="true" />
                {submitting ? "Saving..." : editingTheatreId ? "Update Theatre" : "Create Theatre"}
              </button>
              {editingTheatreId && (
                <button type="button" className="btn btn-secondary" onClick={() => { setEditingTheatreId(null); setTheatreForm(INITIAL_THEATRE_FORM); }}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">City</th>
                  <th scope="col">Address</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {theatres.map((t) => (
                  <tr key={t._id}>
                    <td><strong>{t.name}</strong></td>
                    <td><span className="badge">{t.city}</span></td>
                    <td style={{ color: "var(--muted)" }}>{t.address}</td>
                    <td>
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button type="button" className="btn btn-secondary btn-sm" aria-label={`Edit ${t.name}`} onClick={() => startEditTheatre(t)}>
                          <Pencil size={14} />
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" aria-label={`Delete ${t.name}`} onClick={() => setDeleteTarget({ type: "theatre", id: t._id, name: t.name })}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === "shows" ? (
        <div className="admin-grid">
          <form className="panel-card form-stack" style={{ marginTop: 0 }} onSubmit={handleShowSubmit}>
            <h2 style={{ fontSize: "1.15rem" }}>
              {editingShowId ? "Edit Show" : "Schedule New Show"}
            </h2>
            <div className="field-group">
              <label htmlFor="s-movie" className="field-label">Movie</label>
              <select id="s-movie" required value={showForm.movie} onChange={(e) => setShowForm({ ...showForm, movie: e.target.value })}>
                {movies.map((m) => (
                  <option key={m._id} value={m._id}>{m.title}</option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="s-theatre" className="field-label">Theatre</label>
              <select id="s-theatre" required value={showForm.theatre} onChange={(e) => setShowForm({ ...showForm, theatre: e.target.value })}>
                {theatres.map((t) => (
                  <option key={t._id} value={t._id}>{t.name} ({t.city})</option>
                ))}
              </select>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div className="field-group">
                <label htmlFor="s-date" className="field-label">Date</label>
                <input id="s-date" type="date" required value={showForm.date} onChange={(e) => setShowForm({ ...showForm, date: e.target.value })} />
              </div>
              <div className="field-group">
                <label htmlFor="s-time" className="field-label">Start Time</label>
                <input id="s-time" type="time" required value={showForm.startTime} onChange={(e) => setShowForm({ ...showForm, startTime: e.target.value })} />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.6rem" }}>
              <div className="field-group">
                <label htmlFor="s-fmt" className="field-label">Format</label>
                <input id="s-fmt" required value={showForm.format} onChange={(e) => setShowForm({ ...showForm, format: e.target.value })} />
              </div>
              <div className="field-group">
                <label htmlFor="s-lang" className="field-label">Language</label>
                <input id="s-lang" required value={showForm.language} onChange={(e) => setShowForm({ ...showForm, language: e.target.value })} />
              </div>
              <div className="field-group">
                <label htmlFor="s-screen" className="field-label">Screen</label>
                <input id="s-screen" required value={showForm.screenName} onChange={(e) => setShowForm({ ...showForm, screenName: e.target.value })} />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.6rem" }}>
              <div className="field-group">
                <label htmlFor="s-rec" className="field-label">Recliner ₹</label>
                <input id="s-rec" type="number" min={50} required value={showForm.reclinerPrice} onChange={(e) => setShowForm({ ...showForm, reclinerPrice: e.target.value })} />
              </div>
              <div className="field-group">
                <label htmlFor="s-pri" className="field-label">Prime ₹</label>
                <input id="s-pri" type="number" min={50} required value={showForm.primePrice} onChange={(e) => setShowForm({ ...showForm, primePrice: e.target.value })} />
              </div>
              <div className="field-group">
                <label htmlFor="s-cla" className="field-label">Classic ₹</label>
                <input id="s-cla" type="number" min={50} required value={showForm.classicPrice} onChange={(e) => setShowForm({ ...showForm, classicPrice: e.target.value })} />
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.65rem" }}>
              <button type="submit" className="btn btn-primary" disabled={submitting} style={{ flex: 1 }}>
                <Plus size={16} aria-hidden="true" />
                {submitting ? "Saving..." : editingShowId ? "Update Show" : "Create Show"}
              </button>
              {editingShowId && (
                <button type="button" className="btn btn-secondary" onClick={() => { setEditingShowId(null); setShowForm({ ...INITIAL_SHOW_FORM, movie: movies[0]?._id || "", theatre: theatres[0]?._id || "" }); }}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div>
            <div className="admin-table-toolbar">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <label htmlFor="admin-show-city" className="chip-label">City</label>
                <select
                  id="admin-show-city"
                  className="filter-select"
                  value={showFilterCity}
                  onChange={(e) => {
                    setShowFilterCity(e.target.value);
                    setShowPage(1);
                  }}
                >
                  <option value="All">All Cities ({shows.length})</option>
                  {SUPPORTED_CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", color: "var(--muted)" }}>
                <span>Page {showPage} of {totalShowPages}</span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={showPage <= 1}
                  onClick={() => setShowPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={showPage >= totalShowPages}
                  onClick={() => setShowPage((p) => Math.min(totalShowPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Movie</th>
                    <th scope="col">Theatre</th>
                    <th scope="col">Date &amp; Time</th>
                    <th scope="col">Seats</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedShows.map((s) => (
                    <tr key={s._id}>
                      <td><strong>{s.movie?.title || "Movie"}</strong></td>
                      <td style={{ color: "var(--muted)" }}>{s.theatre?.name} ({s.theatre?.city})</td>
                      <td>{s.date} • {formatDisplayTime(s.startTime)}</td>
                      <td>{s.availableSeats}/{s.totalSeats}</td>
                      <td>
                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <button type="button" className="btn btn-secondary btn-sm" aria-label={`Edit show ${s.date} ${s.startTime}`} onClick={() => startEditShow(s)}>
                            <Pencil size={14} />
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" aria-label={`Delete show ${s.date} ${s.startTime}`} onClick={() => setDeleteTarget({ type: "show", id: s._id, name: `${s.movie?.title || "Show"} (${s.date} ${s.startTime})` })}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="admin-grid">
          <form className="panel-card form-stack" style={{ marginTop: 0 }} onSubmit={handleVerifyReference}>
            <h2 style={{ fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <QrCode size={18} color="var(--primary)" aria-hidden="true" />
              Verify Ticket Reference
            </h2>
            <p style={{ color: "var(--muted)", fontSize: "0.86rem" }}>
              Enter a booking reference code from a customer&apos;s QR pass to validate entry.
            </p>
            <div className="field-group">
              <label htmlFor="verify-ref" className="field-label">Booking Reference</label>
              <input
                id="verify-ref"
                placeholder="CB-20261203-XXXXXXXX"
                value={verifyRef}
                onChange={(e) => setVerifyRef(e.target.value.toUpperCase())}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={verifying}>
              <Search size={16} aria-hidden="true" />
              {verifying ? "Checking..." : "Verify Ticket"}
            </button>

            {verifiedBooking && (
              <div className="checkout-summary-box" style={{ marginTop: "0.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className={`badge ${verifiedBooking.bookingStatus === "cancelled" ? "badge-danger" : "badge-available"}`}>
                    <CheckCircle2 size={12} aria-hidden="true" />
                    {verifiedBooking.bookingStatus.toUpperCase()}
                  </span>
                  <strong>₹{verifiedBooking.totalAmount}</strong>
                </div>
                <div style={{ fontWeight: 700, marginTop: "0.35rem" }}>
                  {verifiedBooking.show?.movie?.title}
                </div>
                <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
                  {verifiedBooking.user?.name} ({verifiedBooking.user?.email})
                </div>
                <div style={{ fontSize: "0.84rem" }}>
                  Seats: <strong>{verifiedBooking.selectedSeats?.map((s) => s.seatNumber).join(", ")}</strong>
                </div>
              </div>
            )}
          </form>

          <div>
            <div className="admin-table-toolbar">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <label htmlFor="admin-booking-status" className="chip-label">Status</label>
                <select
                  id="admin-booking-status"
                  className="filter-select"
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                >
                  <option value="all">All Bookings</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Reference</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Movie &amp; Show</th>
                    <th scope="col">Seats</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", color: "var(--muted)" }}>
                        No bookings match this filter yet.
                      </td>
                    </tr>
                  ) : (
                    bookings.map((b) => (
                      <tr key={b._id}>
                        <td style={{ fontFamily: "monospace", fontWeight: 600 }}>{b.bookingReference}</td>
                        <td>{b.user?.name || "Customer"}</td>
                        <td>
                          <div><strong>{b.show?.movie?.title}</strong></div>
                          <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                            {b.show?.date} • {formatDisplayTime(b.show?.startTime)}
                          </div>
                        </td>
                        <td>{b.selectedSeats?.map((s) => s.seatNumber).join(", ")}</td>
                        <td>₹{b.totalAmount}</td>
                        <td>
                          <span className={`badge ${b.bookingStatus === "cancelled" ? "badge-danger" : "badge-available"}`}>
                            {b.bookingStatus}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.type || "item"}?`}
        message={`Are you sure you want to permanently remove "${deleteTarget?.name || ""}"? This action cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Keep"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default AdminDashboardPage;
