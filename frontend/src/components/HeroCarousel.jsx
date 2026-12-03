import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Info, Play, Star } from "lucide-react";
import ImageWithFallback from "./ImageWithFallback";

const HeroCarousel = ({ movies = [] }) => {
  const trackRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const rafRef = useRef(null);

  const slides = movies.slice(0, 5);

  const scrollToSlide = useCallback(
    (index) => {
      const track = trackRef.current;
      if (!track || slides.length === 0) return;
      const wrappedIndex = ((index % slides.length) + slides.length) % slides.length;
      const slideEl = track.children[wrappedIndex];
      if (!slideEl) return;

      setActiveIndex(wrappedIndex);
      setAnnouncement(`Slide ${wrappedIndex + 1} of ${slides.length}: ${slides[wrappedIndex].title}`);
      track.scrollTo({
        left: slideEl.offsetLeft,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    },
    [slides]
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track || slides.length <= 1) return undefined;

    const handleScroll = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const width = track.clientWidth || 1;
        const nearest = Math.round(track.scrollLeft / width);
        if (nearest >= 0 && nearest < slides.length && nearest !== activeIndex) {
          setActiveIndex(nearest);
        }
      });
    };

    track.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", handleScroll);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [activeIndex, slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return undefined;

    const timer = setInterval(() => {
      scrollToSlide(activeIndex + 1);
    }, 6500);
    return () => clearInterval(timer);
  }, [activeIndex, scrollToSlide, slides.length]);

  if (slides.length === 0) return null;

  return (
    <section
      className="hero-section"
      aria-roledescription="carousel"
      aria-label="Featured Movies"
    >
      <div className="carousel">
        {slides.length > 1 && (
          <div className="carousel-controls">
            <button
              type="button"
              className="carousel-arrow"
              aria-label="Previous featured movie"
              onClick={() => scrollToSlide(activeIndex - 1)}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="carousel-arrow"
              aria-label="Next featured movie"
              onClick={() => scrollToSlide(activeIndex + 1)}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}

        <div ref={trackRef} className="carousel-track" tabIndex={0} role="group" aria-label="Slides">
          {slides.map((movie, idx) => (
            <article
              key={movie._id}
              className="hero-slide"
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} of ${slides.length}`}
            >
              <ImageWithFallback
                src={movie.backdrop}
                alt={`${movie.title} backdrop`}
                variant="backdrop"
                className="hero-backdrop"
                loading="eager"
                fetchPriority={idx === 0 ? "high" : undefined}
              />
              <div className="hero-gradient" aria-hidden="true" />
              <div className="hero-content">
                <div className="hero-badges">
                  <span className="badge badge-glass">
                    {movie.formats?.[0] || "Cinema"} • {movie.certificate || "UA"}
                  </span>
                  <span className="badge badge-rating">
                    <Star size={12} fill="currentColor" aria-hidden="true" />
                    {Number(movie.rating).toFixed(1)}
                  </span>
                </div>

                <h2 className="hero-title">{movie.title}</h2>

                <p className="hero-meta-line">
                  {movie.formats?.slice(0, 3).join(" • ")}
                  {movie.duration ? ` • ${Math.floor(movie.duration / 60)}h ${movie.duration % 60}m` : ""}
                  {movie.genre?.length > 0 ? ` • ${movie.genre.slice(0, 2).join(" • ")}` : ""}
                </p>

                <div className="hero-actions">
                  <Link to={`/movies/${movie._id}/showtimes`} className="btn btn-primary">
                    <Play size={16} fill="currentColor" aria-hidden="true" />
                    Book Tickets
                  </Link>
                  <Link to={`/movies/${movie._id}`} className="btn btn-glass">
                    <Info size={16} aria-hidden="true" />
                    View Details
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>

        <p className="visually-hidden" role="status" aria-live="polite">
          {announcement}
        </p>

        {slides.length > 1 && (
          <nav className="carousel-markers" aria-label="Choose a featured movie slide">
            {slides.map((movie, idx) => (
              <button
                key={movie._id}
                type="button"
                className="carousel-dot"
                aria-label={`Go to slide ${idx + 1}: ${movie.title}`}
                aria-current={idx === activeIndex ? "true" : undefined}
                onClick={() => scrollToSlide(idx)}
              />
            ))}
          </nav>
        )}
      </div>
    </section>
  );
};

export default HeroCarousel;
