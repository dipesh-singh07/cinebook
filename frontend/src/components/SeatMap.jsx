import { useMemo } from "react";

const CATEGORY_ORDER = ["Recliner", "Prime", "Classic"];

const SeatMap = ({ show, selectedSeats = [], onToggleSeat }) => {
  const selectedSet = useMemo(
    () => new Set(selectedSeats.map((s) => s.seatNumber)),
    [selectedSeats]
  );

  const groupedByCategory = useMemo(() => {
    const seats = show?.seats || [];
    const categoryPriceMap = new Map(
      (show?.seatCategories || []).map((c) => [c.name, c.price])
    );

    return CATEGORY_ORDER.map((category) => {
      const catSeats = seats.filter((s) => s.category === category);
      if (catSeats.length === 0) return null;

      const rowsMap = new Map();
      for (const seat of catSeats) {
        if (!rowsMap.has(seat.row)) rowsMap.set(seat.row, []);
        rowsMap.get(seat.row).push(seat);
      }

      const rows = Array.from(rowsMap.entries()).map(([rowName, rowSeats]) => ({
        rowName,
        seats: rowSeats.sort((a, b) => a.number - b.number),
      }));

      return {
        category,
        price: categoryPriceMap.get(category) ?? catSeats[0]?.price ?? 0,
        rows,
      };
    }).filter(Boolean);
  }, [show]);

  return (
    <div className="seat-map-card cinematix-seat-stage">
      <div className="screen-wrap" aria-hidden="true">
        <div className="screen-curve" />
        <p className="screen-label">S C R E E N</p>
      </div>

      <div className="seat-sections">
        {groupedByCategory.map((group) => (
          <section key={group.category} aria-label={`${group.category} seats ₹${group.price}`}>
            <div className="seat-category-header">
              <span>{group.category.toUpperCase()}</span>
              <span>₹{group.price}</span>
            </div>

            {group.rows.map((row) => {
              const midPoint = Math.ceil(row.seats.length / 2);
              return (
                <div key={row.rowName} className="seat-row">
                  <span className="row-label" aria-hidden="true">
                    {row.rowName}
                  </span>
                  {row.seats.map((seat, idx) => {
                    const isBooked = seat.status === "booked";
                    const isHeldByOther = seat.status === "held" && !seat.heldByMe;
                    const isDisabled = isBooked || isHeldByOther;
                    const isSelected = selectedSet.has(seat.seatNumber);
                    const isRecliner = group.category === "Recliner";
                    const stateLabel = isBooked
                      ? "booked"
                      : isHeldByOther
                        ? "temporarily held"
                        : isSelected
                          ? "selected"
                          : "available";

                    return (
                      <span
                        key={seat.seatNumber}
                        style={{ display: "inline-flex", alignItems: "center" }}
                      >
                        {idx === midPoint && <span className="seat-aisle-gap" aria-hidden="true" />}
                        <button
                          type="button"
                          className={`seat-btn ${isRecliner ? "recliner" : ""} ${isHeldByOther ? "held-other" : ""}`}
                          disabled={isDisabled}
                          aria-pressed={isSelected}
                          aria-label={`Seat ${seat.seatNumber}, ${seat.category}, ₹${seat.price}, ${stateLabel}`}
                          onClick={() => onToggleSeat(seat)}
                        >
                          {seat.number}
                        </button>
                      </span>
                    );
                  })}
                  <span className="row-label" aria-hidden="true">
                    {row.rowName}
                  </span>
                </div>
              );
            })}
          </section>
        ))}
      </div>

      <div className="seat-legend seat-legend-bottom" aria-label="Seat status legend">
        <span className="legend-item">
          <span className="legend-swatch selected" aria-hidden="true" />
          Selected
        </span>
        <span className="legend-item">
          <span className="legend-swatch available" aria-hidden="true" />
          Available
        </span>
        <span className="legend-item">
          <span className="legend-swatch held" aria-hidden="true" />
          On Hold
        </span>
        <span className="legend-item">
          <span className="legend-swatch booked" aria-hidden="true" />
          Booked
        </span>
      </div>
    </div>
  );
};

export default SeatMap;
