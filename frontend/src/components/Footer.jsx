import { Clapperboard } from "lucide-react";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <Clapperboard size={18} color="var(--primary)" aria-hidden="true" />
          <strong style={{ color: "var(--text)" }}>CineBook</strong>
          <span>— Precision Cinema Ticketing Across Delhi-NCR, Mumbai & Bengaluru</span>
        </div>
        <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap" }}>
          <Link to="/">Now Showing</Link>
          <Link to="/my-bookings">My Bookings</Link>
          <Link to="/login">Account</Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
