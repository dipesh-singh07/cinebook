export const MovieGridSkeleton = ({ count = 8 }) => (
  <div className="movies-grid" aria-busy="true" aria-label="Loading movies">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="movie-card">
        <div className="skeleton-box" style={{ aspectRatio: "2 / 3", borderRadius: 0 }} />
        <div className="movie-card-body">
          <div className="skeleton-box" style={{ height: 20, width: "78%" }} />
          <div className="skeleton-box" style={{ height: 14, width: "55%" }} />
          <div className="skeleton-box" style={{ height: 22, width: "65%", marginTop: 8 }} />
        </div>
      </div>
    ))}
  </div>
);

export const HeroSkeleton = () => (
  <div className="hero-section">
    <div className="skeleton-box" style={{ height: 440, borderRadius: "var(--radius-xl)" }} />
  </div>
);

export const ShowtimesSkeleton = () => (
  <div className="theatre-list" aria-busy="true" aria-label="Loading showtimes">
    {[1, 2, 3].map((i) => (
      <div key={i} className="theatre-card">
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="skeleton-box" style={{ height: 22, width: "70%" }} />
          <div className="skeleton-box" style={{ height: 14, width: "90%" }} />
        </div>
        <div className="showtime-grid">
          {[1, 2, 3, 4].map((j) => (
            <div key={j} className="skeleton-box" style={{ height: 58, width: 116 }} />
          ))}
        </div>
      </div>
    ))}
  </div>
);
