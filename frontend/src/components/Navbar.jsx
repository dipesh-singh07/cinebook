import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Clapperboard,
  Film,
  LogOut,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Ticket,
  User,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { SUPPORTED_CITIES, useBooking } from "../context/BookingContext";

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { city, setCity, searchQuery, setSearchQuery } = useBooking();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    navigate("/");
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      setMobileOpen(false);
      navigate("/");
    } catch {
      toast.error("Unable to logout right now");
    }
  };

  return (
    <header className="site-header">
      <div className="container navbar-inner">
        <Link to="/" className="brand-logo" aria-label="CineBook Home">
          <span className="brand-mark" aria-hidden="true">
            <Clapperboard size={19} />
          </span>
          <span>
            Cine<span className="brand-accent">Book</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Primary">
          <NavLink to="/" end className="nav-link">
            <Film size={15} aria-hidden="true" />
            Discovery
          </NavLink>

          {isAuthenticated && (
            <NavLink to="/my-bookings" className="nav-link">
              <Ticket size={15} aria-hidden="true" />
              My Bookings
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to="/admin" className="nav-link">
              <ShieldCheck size={15} aria-hidden="true" />
              Admin Studio
            </NavLink>
          )}
        </nav>

        <search className="navbar-search">
          <form className="navbar-search-form" onSubmit={handleSearchSubmit}>
            <Search size={16} className="navbar-search-icon" aria-hidden="true" />
            <label htmlFor="navbar-movie-search" className="visually-hidden">
              Search movies by title, genre, or cast
            </label>
            <input
              id="navbar-movie-search"
              type="search"
              className="navbar-search-input"
              placeholder="Search movies, genres, cast..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="navbar-search-clear"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
              >
                <X size={15} />
              </button>
            )}
          </form>
        </search>

        <div className="navbar-actions">
          <div className="city-select-wrap">
            <MapPin size={15} className="city-select-icon" aria-hidden="true" />
            <label htmlFor="city-selector" className="visually-hidden">
              Select city
            </label>
            <select
              id="city-selector"
              className="city-select"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              {SUPPORTED_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="nav-auth-desktop">
            {isAuthenticated ? (
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <span className="profile-pill" title={user.email}>
                  <span className="profile-avatar" aria-hidden="true">
                    {user.name?.charAt(0)?.toUpperCase() || "U"}
                  </span>
                  <span>{user.name?.split(" ")[0]}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleLogout}
                  aria-label="Log out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm" style={{ borderRadius: "var(--radius-pill)" }}>
                <User size={15} aria-hidden="true" />
                Sign In
              </Link>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          className="container"
          style={{
            paddingBottom: "1rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
            borderTop: "1px solid var(--border)",
            paddingTop: "0.85rem",
          }}
        >
          <search>
            <form className="navbar-search-form" onSubmit={handleSearchSubmit}>
              <Search size={17} className="navbar-search-icon" aria-hidden="true" />
              <label htmlFor="mobile-movie-search" className="visually-hidden">
                Search movies
              </label>
              <input
                id="mobile-movie-search"
                type="search"
                className="navbar-search-input"
                placeholder="Search movies..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>
          </search>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            <Link to="/" className="btn btn-secondary btn-sm" onClick={() => setMobileOpen(false)}>
              Discovery
            </Link>
            {isAuthenticated && (
              <Link
                to="/my-bookings"
                className="btn btn-secondary btn-sm"
                onClick={() => setMobileOpen(false)}
              >
                My Bookings
              </Link>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="btn btn-secondary btn-sm"
                onClick={() => setMobileOpen(false)}
              >
                Admin Studio
              </Link>
            )}
            {isAuthenticated ? (
              <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
                Sign Out ({user.name?.split(" ")[0]})
              </button>
            ) : (
              <Link
                to="/login"
                className="btn btn-primary btn-sm"
                onClick={() => setMobileOpen(false)}
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
