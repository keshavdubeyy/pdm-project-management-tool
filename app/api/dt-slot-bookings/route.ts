import { createClient } from "@supabase/supabase-js"
import nodemailer from "nodemailer"

import {
  DT_BOOKINGS_OPEN,
  DT_SLOT_CAPACITY,
  DT_SLOTS,
  dtGoogleCalendarUrl,
  dtSlotIcs,
  dtSlotLabel,
} from "@/lib/dt-slots"

/** The temporary Design Thinking viva booking form. No sign-in.
 *
 * A student picks their name and the page fills in their roll number. The
 * page only ever sees seat counts, never who is in a slot. Everything runs with the
 * service-role key; the tables are closed to the browser by RLS. */

export const dynamic = "force-dynamic"

const WINDOW_MS = 60_000
// Generous: a whole class on college Wi-Fi can share one IP.
const MAX_TRIES = 300
const tries = new Map<string, number[]>()

/** Best effort: each server instance counts for itself. */
function limited(key: string) {
  const now = Date.now()
  const recent = (tries.get(key) ?? []).filter((t) => now - t < WINDOW_MS)
  recent.push(now)
  tries.set(key, recent)
  return recent.length > MAX_TRIES
}

const fail = (error: string, status: number) =>
  Response.json({ error }, { status })

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

type Admin = NonNullable<ReturnType<typeof admin>>

async function seatsTaken(db: Admin) {
  const { data, error } = await db.from("dt_bookings").select("slot")
  if (error) throw error
  const taken: Record<string, number> = {}
  for (const slot of DT_SLOTS) taken[slot.id] = 0
  for (const row of data ?? []) taken[row.slot] = (taken[row.slot] ?? 0) + 1
  return taken
}

/** Names for the picker and the seat counts. */
export async function GET() {
  const db = admin()
  if (!db) return fail("The form is not set up yet. Contact the TA.", 500)
  try {
    const { data: students, error } = await db
      .from("dt_students")
      .select("name, roll")
      .order("name")
    if (error) throw error
    return Response.json({
      open: DT_BOOKINGS_OPEN,
      capacity: DT_SLOT_CAPACITY,
      students: (students ?? []).map((s) => ({
        name: s.name as string,
        roll: s.roll as string,
      })),
      taken: await seatsTaken(db),
    })
  } catch {
    return fail("Could not load the slots. Refresh the page.", 500)
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const emailsSent = new Map<string, number[]>()

/** At most 3 confirmation emails per student per 10 minutes, so the form
 * can't be used to spam an address. Best effort, per server instance. */
function emailLimited(roll: string) {
  const now = Date.now()
  const recent = (emailsSent.get(roll) ?? []).filter(
    (t) => now - t < 10 * WINDOW_MS
  )
  if (recent.length >= 3) return true
  recent.push(now)
  emailsSent.set(roll, recent)
  return false
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** A confirmation with the calendar invite attached. Returns an error message,
 * or null when it was sent. */
async function sendConfirmation(
  to: string,
  name: string,
  roll: string,
  slot: string
) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    return "Email isn't set up. Use Add to calendar instead."
  }
  if (emailLimited(roll))
    return "Too many emails. Wait a few minutes and try again."
  const when = dtSlotLabel(slot)
  const calendar = dtGoogleCalendarUrl(slot)
  const text = [
    `Hi ${name},`,
    "",
    `Your Design Thinking viva slot is confirmed: ${when}.`,
    "",
    "Five students report together in each slot, and each viva takes 6–10 minutes. Please arrive a few minutes early.",
    "",
    "The calendar invite is attached. To add it to Google Calendar instead:",
    calendar,
    "",
    "Slots are final. If something is wrong, contact the TA.",
  ].join("\n")
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.5;color:#181d27">
<p>Hi ${escapeHtml(name)},</p>
<p>Your Design Thinking viva slot is confirmed:</p>
<p style="font-size:18px;font-weight:600;margin:16px 0">${escapeHtml(when)}</p>
<p>Five students report together in each slot, and each viva takes 6–10 minutes. Please arrive a few minutes early.</p>
<p>The calendar invite is attached. Or <a href="${escapeHtml(calendar)}">add it to Google Calendar</a>.</p>
<p style="color:#535862">Slots are final. If something is wrong, contact the TA.</p>
</div>`
  try {
    const transport = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, ""),
      },
    })
    await transport.sendMail({
      from: `Design Thinking TA <${process.env.GMAIL_USER}>`,
      to,
      subject: `Viva slot confirmed: ${when}`,
      text,
      html,
      icalEvent: {
        method: "PUBLISH",
        filename: "design-thinking-viva.ics",
        content: dtSlotIcs(slot, roll),
      },
    })
    return null
  } catch {
    return "Couldn't send the email. Check the address, or use Add to calendar."
  }
}

type Body = {
  action?: unknown
  name?: unknown
  roll?: unknown
  slot?: unknown
  email?: unknown
}

/** lookup: check name + roll, return the current booking.
 *  book:   book a slot, once (bookings are final); emails a confirmation if
 *          `email` is given.
 *  email:  email a confirmation of the current booking. */
export async function POST(request: Request) {
  const db = admin()
  if (!db) return fail("The form is not set up yet. Contact the TA.", 500)

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"
  if (limited(ip))
    return fail("Too many tries. Wait a minute and try again.", 429)

  let body: Body
  try {
    body = (await request.json()) as Body
  } catch {
    return fail("Something went wrong. Try again.", 400)
  }
  const action = String(body.action ?? "")
  const name = String(body.name ?? "").trim()
  const roll = String(body.roll ?? "").replace(/\s+/g, "")
  if (!name || !roll)
    return fail("Pick your name and enter your roll number.", 400)

  const { data: student } = await db
    .from("dt_students")
    .select("roll")
    .eq("name", name)
    .maybeSingle()
  if (!student || String(student.roll).toLowerCase() !== roll.toLowerCase()) {
    return fail(
      "That roll number doesn't match the name you picked. Check both, or contact the TA.",
      403
    )
  }
  const studentRoll = student.roll as string
  const email = String(body.email ?? "").trim()
  if (email && !EMAIL_RE.test(email))
    return fail("Check your email address.", 400)

  try {
    if (action === "book" && !DT_BOOKINGS_OPEN) {
      return fail("Bookings are closed. Contact the TA.", 403)
    }

    if (action === "book") {
      const slot = String(body.slot ?? "")
      if (!DT_SLOTS.some((s) => s.id === slot)) return fail("Pick a time.", 400)
      // Bookings are final. A student who already has one (another tab, a
      // double tap) just gets it back; the database refuses a move too.
      const { data: existing } = await db
        .from("dt_bookings")
        .select("slot")
        .eq("roll", studentRoll)
        .maybeSingle()
      const { data, error } = existing
        ? { data: "already", error: null }
        : await db.rpc("dt_book", {
            p_roll: studentRoll,
            p_slot: slot,
            p_capacity: DT_SLOT_CAPACITY,
          })
      if (error) throw error
      if (data === "full") {
        return Response.json(
          {
            error:
              "Someone just took the last seat in that slot. Pick another time.",
            taken: await seatsTaken(db),
          },
          { status: 409 }
        )
      }
    } else if (action === "email") {
      if (!email) return fail("Enter your email.", 400)
    } else if (action !== "lookup") {
      return fail("Something went wrong. Try again.", 400)
    }

    const { data: booking, error } = await db
      .from("dt_bookings")
      .select("slot")
      .eq("roll", studentRoll)
      .maybeSingle()
    if (error) throw error
    const current = (booking?.slot as string | undefined) ?? null

    // A failed email never undoes a booking; the page shows why it didn't go.
    let emailed: string | null = null
    let emailError: string | null = null
    if (email && current && (action === "book" || action === "email")) {
      emailError = await sendConfirmation(email, name, studentRoll, current)
      if (!emailError) emailed = email
    } else if (action === "email") {
      return fail("You don't have a booking yet.", 400)
    }

    return Response.json({
      slot: current,
      taken: await seatsTaken(db),
      emailed,
      emailError,
    })
  } catch {
    return fail("Could not save. Try again in a moment.", 500)
  }
}
