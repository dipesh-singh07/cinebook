import { RotateCcw } from "lucide-react";

const MovieFilters = ({
  genres = [],
  languages = [],
  formats = [],
  selectedGenre,
  selectedLanguage,
  selectedFormat,
  onGenreChange,
  onLanguageChange,
  onFormatChange,
  onReset,
}) => {
  const hasActiveFilter =
    selectedGenre !== "All" || selectedLanguage !== "All" || selectedFormat !== "All";

  return (
    <section className="filters-bar" aria-label="Filter movies">
      <div className="filter-row">
        <div className="chip-group" role="group" aria-label="Filter by genre">
          <span className="chip-label">Genre</span>
          {["All", ...genres].map((g) => (
            <button
              key={g}
              type="button"
              className="filter-chip"
              aria-pressed={selectedGenre === g}
              onClick={() => onGenreChange(g)}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-row">
        <div className="filter-selects">
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <label htmlFor="filter-language" className="chip-label">
              Language
            </label>
            <select
              id="filter-language"
              className="filter-select"
              value={selectedLanguage}
              onChange={(e) => onLanguageChange(e.target.value)}
            >
              <option value="All">All Languages</option>
              {languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <label htmlFor="filter-format" className="chip-label">
              Format
            </label>
            <select
              id="filter-format"
              className="filter-select"
              value={selectedFormat}
              onChange={(e) => onFormatChange(e.target.value)}
            >
              <option value="All">All Formats</option>
              {formats.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilter && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
            <RotateCcw size={14} aria-hidden="true" />
            Clear Filters
          </button>
        )}
      </div>
    </section>
  );
};

export default MovieFilters;
