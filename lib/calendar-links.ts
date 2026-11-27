/** Links and a file that put one event in someone's own calendar. */

export type CalendarEvent = {
  title: string
  /** Exact instants. */
  start: Date
  end: Date
  details?: string
  location?: string
}

/** 20261204T040000Z: the basic UTC form Google and .ics files use. */
const basicUtc = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "")

/** Google Calendar's "new event" page, filled in. */
export function googleCalendarUrl(e: CalendarEvent): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${basicUtc(e.start)}/${basicUtc(e.end)}`,
  })
  if (e.details) params.set("details", e.details)
  if (e.location) params.set("location", e.location)
  return `https://calendar.google.com/calendar/render?${params}`
}

/** Outlook on the web's "new event" page, filled in. `work` is a Microsoft 365
 * (school or work) account; otherwise a personal Outlook.com one. */
export function outlookCalendarUrl(e: CalendarEvent, work = true): string {
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: e.title,
    startdt: e.start.toISOString(),
    enddt: e.end.toISOString(),
  })
  if (e.details) params.set("body", e.details)
  if (e.location) params.set("location", e.location)
  const host = work ? "outlook.office.com" : "outlook.live.com"
  return `https://${host}/calendar/0/deeplink/compose?${params}`
}

/** An .ics file, for Apple Calendar, desktop Outlook and anything else. */
export function icsFile(e: CalendarEvent, uid: string): string {
  // Commas, semicolons and backslashes are escaped; newlines become \n.
  const text = (s: string) =>
    s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n")
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PDM ProjectGarage//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${basicUtc(new Date())}`,
    `DTSTART:${basicUtc(e.start)}`,
    `DTEND:${basicUtc(e.end)}`,
    `SUMMARY:${text(e.title)}`,
    ...(e.details ? [`DESCRIPTION:${text(e.details)}`] : []),
    ...(e.location ? [`LOCATION:${text(e.location)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ]
  return lines.join("\r\n") + "\r\n"
}

/** Save an .ics file through the browser. */
export function downloadIcs(e: CalendarEvent, uid: string, filename: string) {
  const blob = new Blob([icsFile(e, uid)], {
    type: "text/calendar;charset=utf-8",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Put the event in the calendar that goes with this email address: Google for
 * Gmail, Outlook on the web for Microsoft 365 (the institute's addresses) and
 * personal Outlook.com, and otherwise an .ics file, which the computer opens in
 * its own calendar app. */
export function addToCalendarFor(
  email: string | undefined,
  e: CalendarEvent,
  uid: string,
  filename: string
) {
  const domain = email?.split("@")[1]?.toLowerCase() ?? ""
  const open = (url: string) => window.open(url, "_blank", "noopener")
  if (domain === "gmail.com" || domain === "googlemail.com") {
    open(googleCalendarUrl(e))
  } else if (domain === "iiit.ac.in" || domain.endsWith(".iiit.ac.in")) {
    open(outlookCalendarUrl(e, true))
  } else if (/^(outlook|hotmail|live|msn)\.[a-z.]+$/.test(domain)) {
    open(outlookCalendarUrl(e, false))
  } else {
    downloadIcs(e, uid, filename)
  }
}
