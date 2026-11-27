/*
  Opening hours: "is the cart open right now?" and "which pickup times can
  we offer?". Everything is worked out in Israel time, whatever time zone
  the customer's phone is set to.

  Reads:   window.DLUSHAS.hours, .closedDates, .config
  Exposes: window.DLUSHAS_HOURS = { status(), pickupSlots() }
*/
(function () {
  const { hours, closedDates, config } = window.DLUSHAS;
  const DAY_NAMES = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
  const DAY_MS = 24 * 60 * 60 * 1000;

  // "07:30" -> 450 (minutes since midnight), and back again.
  const toMinutes = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  };
  const toClock = (minutes) => Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0");

  // The current date and time in Israel.
  // For testing, add ?now=2026-11-25T10:00 to the page address.
  function nowInIsrael() {
    const test = new URLSearchParams(location.search).get("now");
    const match = test && test.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    let p;
    if (match) {
      p = { year: match[1], month: match[2], day: match[3], hour: match[4], minute: match[5] };
    } else {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jerusalem",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).formatToParts(new Date());
      p = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    }
    return {
      // Midnight of today's Israeli date, stored as UTC so day arithmetic is simple.
      day: new Date(Date.UTC(+p.year, +p.month - 1, +p.day)),
      minutes: +p.hour * 60 + +p.minute,
    };
  }

  // Opening ranges for a given day, in minutes: [[450, 840], [960, 1170]].
  function rangesFor(day) {
    const iso = day.toISOString().slice(0, 10);
    if (closedDates.includes(iso)) return [];
    return (hours[day.getUTCDay()] || []).map(([open, close]) => [toMinutes(open), toMinutes(close)]);
  }

  const addDays = (day, n) => new Date(day.getTime() + n * DAY_MS);

  // "היום", "מחר" or "ביום רביעי".
  function dayLabel(offset, day) {
    if (offset === 0) return "היום";
    if (offset === 1) return "מחר";
    return "ביום " + DAY_NAMES[day.getUTCDay()];
  }

  // Is the cart open now, and what should the little status line say?
  function status() {
    const now = nowInIsrael();
    const current = rangesFor(now.day).find(([open, close]) => now.minutes >= open && now.minutes < close);
    if (current) return { open: true, text: "פתוח עכשיו, עד " + toClock(current[1]) };

    for (let offset = 0; offset <= 7; offset++) {
      const day = addDays(now.day, offset);
      const next = rangesFor(day).find(([open]) => offset > 0 || open > now.minutes);
      if (next) return { open: false, text: "סגור כרגע. נפתח " + dayLabel(offset, day) + " ב-" + toClock(next[0]) };
    }
    return { open: false, text: "סגור כרגע" };
  }

  // Pickup times for the nearest day that still has any.
  // Returns { label: "היום", slots: [{ value, text }] }.
  function pickupSlots() {
    const now = nowInIsrael();
    const step = config.slotMinutes;
    const lead = config.leadMinutes;

    for (let offset = 0; offset <= 7; offset++) {
      const day = addDays(now.day, offset);
      const label = dayLabel(offset, day);
      const slots = [];

      for (const [open, close] of rangesFor(day)) {
        // Earliest moment an order could be ready in this range.
        let first = open + lead;
        if (offset === 0) first = Math.max(first, now.minutes + lead);
        first = Math.ceil(first / step) * step;

        // "As soon as possible" only makes sense while the cart is open.
        if (offset === 0 && now.minutes >= open && now.minutes + lead < close) {
          slots.push({ value: "asap", text: "כמה שיותר מהר (בערך " + lead + " דקות)" });
        }
        for (let t = first; t <= close - step; t += step) {
          slots.push({ value: label + " " + toClock(t), text: label + " ב-" + toClock(t) });
        }
      }
      if (slots.length) return { label, slots };
    }
    return { label: "", slots: [] };
  }

  window.DLUSHAS_HOURS = { status, pickupSlots };
})();
