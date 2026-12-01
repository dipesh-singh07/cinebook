const DEFAULT_SEAT_CONFIG = {
  Recliner: { rows: ["A", "B"], seatsPerRow: 10, defaultPrice: 650 },
  Prime: { rows: ["C", "D", "E", "F"], seatsPerRow: 12, defaultPrice: 380 },
  Classic: { rows: ["G", "H", "I", "J"], seatsPerRow: 12, defaultPrice: 240 },
};

/**
 * Generates an independent seat inventory array and category pricing metadata for a Show.
 * @param {Object} pricingOverrides Optional pricing per category { Recliner, Prime, Classic }
 * @param {Object} layoutOverrides Optional row layout overrides
 */
const generateShowSeats = (pricingOverrides = {}, layoutOverrides = {}) => {
  const seatCategories = [];
  const seats = [];

  for (const category of ["Recliner", "Prime", "Classic"]) {
    const defaults = DEFAULT_SEAT_CONFIG[category];
    const layout = layoutOverrides[category] || {};
    const rows = Array.isArray(layout.rows) && layout.rows.length > 0 ? layout.rows : defaults.rows;
    const seatsPerRow = Number(layout.seatsPerRow) > 0 ? Number(layout.seatsPerRow) : defaults.seatsPerRow;
    const price =
      Number(pricingOverrides[category]) > 0
        ? Number(pricingOverrides[category])
        : defaults.defaultPrice;

    seatCategories.push({
      name: category,
      price,
      rows,
      seatsPerRow,
    });

    for (const row of rows) {
      for (let num = 1; num <= seatsPerRow; num += 1) {
        seats.push({
          seatNumber: `${row}${num}`,
          row,
          number: num,
          category,
          price,
          status: "available",
        });
      }
    }
  }

  return {
    seatConfiguration: {
      rows: seatCategories.flatMap((c) => c.rows),
      totalSeats: seats.length,
    },
    seatCategories,
    seats,
  };
};

module.exports = { generateShowSeats, DEFAULT_SEAT_CONFIG };
