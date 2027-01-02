import ICAL from "ical.js";

/** Returns every YYYY-MM-DD (within the range) that has at least one event. */
export function busyDates(ics: string, from: Date, to: Date): string[] {
  const root = new ICAL.Component(ICAL.parse(ics));
  const zone = String(
    root.getFirstPropertyValue("x-wr-timezone") ?? "America/Edmonton"
  );
  for (const tz of root.getAllSubcomponents("vtimezone")) {
    ICAL.TimezoneService.register(tz);
  }
  const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: zone });
  const days = new Set<string>();

  const add = (start: ICAL.Time, end: ICAL.Time) => {
    let first: string;
    let last: string;
    if (start.isDate) {
      // all-day events: the end date is exclusive
      const e = end.clone();
      e.adjust(-1, 0, 0, 0);
      first = start.toString();
      last = e.toString();
    } else {
      const s = start.toJSDate();
      const e = end.toJSDate();
      first = dayFormat.format(s);
      last = dayFormat.format(new Date(Math.max(+s, +e - 1)));
    }
    const d = new Date(`${first}T00:00:00Z`);
    for (let key = first; key <= last; ) {
      days.add(key);
      d.setUTCDate(d.getUTCDate() + 1);
      key = d.toISOString().slice(0, 10);
    }
  };

  const events = root
    .getAllSubcomponents("vevent")
    .map((c) => new ICAL.Event(c));
  const changed = events.filter((e) => e.isRecurrenceException());
  // unconfirmed requests (title starts with PENDING) don't block the day
  const cancelled = (e: ICAL.Event) =>
    e.component.getFirstPropertyValue("status") === "CANCELLED" ||
    String(e.summary ?? "").startsWith("PENDING");

  for (const event of events) {
    if (event.isRecurrenceException()) {
      if (!cancelled(event)) add(event.startDate, event.endDate);
      continue;
    }
    if (cancelled(event)) continue;
    if (!event.isRecurring()) {
      add(event.startDate, event.endDate);
      continue;
    }
    // occurrences that were moved or cancelled are handled above
    const skip = new Set(
      changed
        .filter((c) => c.uid === event.uid)
        .map((c) => c.recurrenceId.toString())
    );
    const it = event.iterator();
    for (let i = 0, next = it.next(); next && i < 5000; i++, next = it.next()) {
      if (next.toJSDate() > to) break;
      if (skip.has(next.toString())) continue;
      const end = next.clone();
      end.addDuration(event.duration);
      add(next, end);
    }
  }

  const min = from.toISOString().slice(0, 10);
  const max = to.toISOString().slice(0, 10);
  return [...days].filter((k) => k >= min && k <= max).sort();
}
