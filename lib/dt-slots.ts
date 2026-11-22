/** Design Thinking viva slots, for the temporary /dt-slot-bookings form.
 *
 * Shared by the page and the API route. The ids are also listed in the
 * `dt_bookings.slot` check in supabase/dt-slot-bookings.sql: change both
 * together. */

export const DT_SLOT_CAPACITY = 5

/** Flip to false to close the form. The page then shows bookings as read-only. */
export const DT_BOOKINGS_OPEN = true

/** How long each calendar event lasts: the whole reporting window. */
const SLOT_MINUTES = 45

export type DtSlot = { id: string; day: string; time: string; start: string }

export const DT_DAYS = [
  { id: "tue", label: "Tuesday 24 Nov", date: "2026-11-24" },
  { id: "wed", label: "Wednesday 25 Nov", date: "2026-11-25" },
] as const

export const DT_SLOTS: DtSlot[] = [
  { id: "tue-1700", day: "tue", time: "5:00 PM", start: "17:00" },
  { id: "tue-1745", day: "tue", time: "5:45 PM", start: "17:45" },
  { id: "tue-1830", day: "tue", time: "6:30 PM", start: "18:30" },
  { id: "wed-1700", day: "wed", time: "5:00 PM", start: "17:00" },
  { id: "wed-1745", day: "wed", time: "5:45 PM", start: "17:45" },
  { id: "wed-1830", day: "wed", time: "6:30 PM", start: "18:30" },
]

export function dtSlotLabel(id: string) {
  const slot = DT_SLOTS.find((s) => s.id === id)
  if (!slot) return id
  const day = DT_DAYS.find((d) => d.id === slot.day)?.label ?? slot.day
  return `${day}, ${slot.time}`
}

/** Start and end of a slot as real instants (the times are IST). */
function slotWindow(id: string) {
  const slot = DT_SLOTS.find((s) => s.id === id)
  const day = DT_DAYS.find((d) => d.id === slot?.day)
  if (!slot || !day) return null
  const start = new Date(`${day.date}T${slot.start}:00+05:30`)
  const end = new Date(start.getTime() + SLOT_MINUTES * 60_000)
  return { start, end }
}

/** 20261124T113000Z */
const icsTime = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")

const EVENT_TITLE = "Design Thinking viva"
const eventDetails = (id: string) =>
  `Your Design Thinking viva slot: ${dtSlotLabel(id)}. ` +
  "Five students report together; each viva takes 6–10 minutes. " +
  "Please arrive a few minutes early."

/** A calendar file. The UID is per student, so importing a newer file after
 * changing slots updates the event instead of adding a second one. */
export function dtSlotIcs(id: string, roll: string) {
  const window = slotWindow(id)
  if (!window) return ""
  const now = new Date()
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PDM//Design Thinking viva//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:dt-viva-${roll}@pdm-project-manager`,
    `SEQUENCE:${Math.floor(now.getTime() / 1000)}`,
    `DTSTAMP:${icsTime(now)}`,
    `DTSTART:${icsTime(window.start)}`,
    `DTEND:${icsTime(window.end)}`,
    `SUMMARY:${EVENT_TITLE}`,
    `DESCRIPTION:${eventDetails(id).replace(/[,;]/g, "\\$&")}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Design Thinking viva in 30 minutes",
    "TRIGGER:-PT30M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n")
}

export function dtGoogleCalendarUrl(id: string) {
  const window = slotWindow(id)
  if (!window) return ""
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: EVENT_TITLE,
    dates: `${icsTime(window.start)}/${icsTime(window.end)}`,
    details: eventDetails(id),
    ctz: "Asia/Kolkata",
  })
  return `https://calendar.google.com/calendar/render?${params}`
}
