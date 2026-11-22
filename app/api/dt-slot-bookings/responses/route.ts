import { createClient } from "@supabase/supabase-js"

import { DT_SLOTS } from "@/lib/dt-slots"

/** The TA's side of the Design Thinking viva form: every booking with names,
 * who hasn't booked, and removing a booking made under the wrong name.
 *
 * The caller sends their app sign-in token. Coordinators and the TAs listed
 * below get through; everyone else is refused. */

export const dynamic = "force-dynamic"

/** People who may see responses besides coordinators. */
const TA_EMAILS = ["keshav.dubey@students.iiit.ac.in"]

const fail = (error: string, status: number) =>
  Response.json({ error }, { status })

async function ta(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return { error: fail("Not set up.", 500) }
  const admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "")
  if (!token) return { error: fail("Sign in first.", 401) }
  const { data: caller } = await admin.auth.getUser(token)
  const email = caller.user?.email?.toLowerCase()
  if (!email) return { error: fail("Sign in first.", 401) }

  if (!TA_EMAILS.includes(email)) {
    const { data: person } = await admin
      .from("people")
      .select("data")
      .eq("data->>email", email)
      .maybeSingle()
    const roles = (person?.data as { roles?: string[] } | undefined)?.roles
    if (!roles?.includes("coordinator")) {
      return { error: fail("Only the TA and coordinators can see responses.", 403) }
    }
  }
  return { admin }
}

export async function GET(request: Request) {
  const auth = await ta(request)
  if ("error" in auth) return auth.error
  const { admin } = auth

  const [students, bookings] = await Promise.all([
    admin.from("dt_students").select("roll, name").order("name"),
    admin.from("dt_bookings").select("roll, slot, booked_at").order("booked_at"),
  ])
  if (students.error || bookings.error) {
    return fail("Could not read the bookings.", 500)
  }

  const nameOf = new Map(students.data.map((s) => [s.roll as string, s.name as string]))
  const bookedRolls = new Set(bookings.data.map((b) => b.roll as string))

  return Response.json({
    slots: DT_SLOTS.map((slot) => ({
      id: slot.id,
      students: bookings.data
        .filter((b) => b.slot === slot.id)
        .map((b) => ({
          roll: b.roll as string,
          name: nameOf.get(b.roll as string) ?? b.roll,
          bookedAt: b.booked_at as string,
        })),
    })),
    notBooked: students.data
      .filter((s) => !bookedRolls.has(s.roll as string))
      .map((s) => ({ roll: s.roll as string, name: s.name as string })),
    total: students.data.length,
  })
}

/** Remove one booking, e.g. one made under someone else's name. The student
 * can then book again. */
export async function DELETE(request: Request) {
  const auth = await ta(request)
  if ("error" in auth) return auth.error
  const roll = new URL(request.url).searchParams.get("roll")
  if (!roll) return fail("Which booking?", 400)
  const { error } = await auth.admin.from("dt_bookings").delete().eq("roll", roll)
  if (error) return fail("Could not remove it.", 500)
  return Response.json({ ok: true })
}
