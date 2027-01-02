// Sends a booking to the Google Apps Script that writes it into the calendar.
// Setup: docs/google-calendar-script.js
export async function POST(request: Request) {
  const url = process.env.BOOKING_SCRIPT_URL;
  const secret = process.env.BOOKING_SCRIPT_SECRET;
  if (!url || !secret) {
    console.error("BOOKING_SCRIPT_URL or BOOKING_SCRIPT_SECRET is not set");
    return Response.json({ ok: false }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const dates: string[] = Array.isArray(body?.dates)
    ? body.dates
        .filter((d: unknown) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))
        .slice(0, 10)
    : [];
  const clean = (v: unknown) => String(v ?? "").trim().slice(0, 200);
  const grades = clean(body?.grades);
  const students = clean(body?.students);
  if (!dates.length || !grades || !students) {
    return Response.json({ ok: false }, { status: 400 });
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      body: JSON.stringify({ secret, dates, grades, students, lessons: clean(body?.lessons) }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error("script rejected the request");
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Calendar booking failed:", error);
    return Response.json({ ok: false }, { status: 502 });
  }
}
