import { busyDates } from "@/lib/busyDates";

const CALENDAR_ID =
  "c_121b45b9ed5cde625e940a4ac685a0da2eb779ca1f4f21c243ffd8982d31ac87@group.calendar.google.com";

// Set GOOGLE_CALENDAR_ICS_URL to the calendar's "Secret address in iCal format"
// to keep the calendar private. Without it, the calendar must be public.
const ICS_URL =
  process.env.GOOGLE_CALENDAR_ICS_URL ??
  `https://calendar.google.com/calendar/ical/${encodeURIComponent(CALENDAR_ID)}/public/basic.ics`;

export async function GET() {
  try {
    const res = await fetch(ICS_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`Calendar responded ${res.status}`);
    const from = new Date(Date.now() - 86_400_000);
    const to = new Date(Date.now() + 550 * 86_400_000);
    // only dates leave the server, never event titles or details
    return Response.json({ busy: busyDates(await res.text(), from, to) });
  } catch (error) {
    console.error("Availability lookup failed:", error);
    return Response.json({ error: "unavailable" }, { status: 502 });
  }
}
