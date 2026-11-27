/** The upcoming jury, shown as a card beside a student's plan until its date
 * has passed. Fixed here in code: edit and redeploy. Set it to `null` to take
 * the card down early. */
export const UPCOMING_JURY: {
  /** The day, as YYYY-MM-DD. The card shows until the end of this day. */
  date: string
  title: string
  /** As shown on the card. */
  time: string
  /** The same times for "Add to calendar", 24-hour HH:MM, local to the
   * offset below. */
  start: string
  end: string
  /** UTC offset of those times, e.g. "+05:30" for India. */
  utcOffset: string
  /** Optional, put on the calendar event. */
  location?: string
  /** Lines under the time; the first is the main one, the rest quieter.
   * e.g. "7–8 min presentation", "5 min Q&A per team". */
  format: string[]
} | null = {
  date: "2026-12-04",
  title: "Final Project Jury",
  time: "9:30 AM – 1:30 PM",
  start: "09:30",
  end: "13:30",
  utcOffset: "+05:30",
  format: ["7–8 min presentation", "5 min Q&A per team"],
}
