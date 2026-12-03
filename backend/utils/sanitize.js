/**
 * Coerces a query/input value to a trimmed plain string, rejecting objects/arrays
 * to prevent NoSQL operator injection (e.g. ?genre[$ne]=Action).
 */
const asPlainString = (value) => {
  if (typeof value !== "string") return "";
  return value.trim();
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatDateYMD = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatTimeHHMM = (date = new Date()) => {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

/**
 * Parses a show's YYYY-MM-DD + HH:mm into a local Date instance.
 */
const parseShowDateTime = (dateStr, timeStr) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || "") || !/^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr || "")) {
    return null;
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
};

const isShowStartedOrPast = (show, now = new Date()) => {
  const showStart = parseShowDateTime(show?.date, show?.startTime);
  if (!showStart) return false;
  return showStart.getTime() <= now.getTime();
};

module.exports = {
  asPlainString,
  escapeRegex,
  formatDateYMD,
  formatTimeHHMM,
  parseShowDateTime,
  isShowStartedOrPast,
};
