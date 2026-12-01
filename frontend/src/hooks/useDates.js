import { useMemo } from "react";

export const formatDateYMD = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const useUpcomingDates = (days = 7) => {
  return useMemo(() => {
    const list = [];
    const base = new Date();
    base.setHours(0, 0, 0, 0);

    for (let i = 0; i < days; i += 1) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      list.push({
        value: formatDateYMD(d),
        dayShort: i === 0 ? "Today" : d.toLocaleDateString("en-IN", { weekday: "short" }),
        dateNum: d.getDate(),
        monthShort: d.toLocaleDateString("en-IN", { month: "short" }),
      });
    }
    return list;
  }, [days]);
};

export const formatDisplayTime = (hhmm) => {
  if (!hhmm || !hhmm.includes(":")) return hhmm;
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${mStr} ${suffix}`;
};
