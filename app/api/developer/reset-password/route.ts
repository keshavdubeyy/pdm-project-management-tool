import { randomInt } from "node:crypto"

import { developerAdmin } from "@/lib/developer-auth"

/** Gives one person a fresh temporary password, from the /developer page.
 *
 * The same reset as `scripts/create-accounts.mjs --only <email>`, without the
 * terminal: a new password is saved on their account, they are marked as
 * "still on an issued password" so the app asks them to choose their own on
 * next sign-in, and the password is returned once for the developer to pass
 * on. Nothing is emailed. Only callers on DEVELOPER_EMAILS get this far.
 */

export const dynamic = "force-dynamic"

// No 0/O, 1/l/I: these get read out and typed in by hand.
const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const generate = () =>
  Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")

const fail = (error: string, status: number) =>
  Response.json({ error }, { status })

export type ResetPasswordResult = {
  name: string
  email: string
  password: string
  /** True when they had no account yet and one was made. */
  created: boolean
}

export async function POST(request: Request) {
  const auth = await developerAdmin(request)
  if ("error" in auth) return auth.error
  const { admin } = auth

  let personId = ""
  try {
    const body = (await request.json()) as { personId?: unknown }
    personId = String(body.personId ?? "").trim()
  } catch {
    return fail("Choose a person.", 400)
  }
  if (!personId) return fail("Choose a person.", 400)

  const { data: row } = await admin
    .from("people")
    .select("data")
    .eq("id", personId)
    .maybeSingle()
  const person = row?.data as { name?: string; email?: string } | undefined
  const email = person?.email?.trim().toLowerCase()
  if (!person || !email) return fail("That person has no email on file.", 404)

  let user:
    | Awaited<
        ReturnType<typeof admin.auth.admin.listUsers>
      >["data"]["users"][number]
    | undefined
  for (let page = 1; !user; page++) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    })
    if (error) return fail(error.message, 500)
    user = data.users.find(
      (u) =>
        u.app_metadata?.personId === personId ||
        u.email?.toLowerCase() === email
    )
    if (data.users.length < 200) break
  }

  const password = generate()
  // Stamped as issued, so /get-password stays closed to anyone else typing
  // their email, and the funnel counts them as assigned.
  const app_metadata = {
    personId,
    tempPasswordShownAt: new Date().toISOString(),
  }

  if (user) {
    const { error } = await admin.auth.admin.updateUserById(user.id, {
      password,
      app_metadata,
      user_metadata: { password_set: false },
    })
    if (error) return fail(error.message, 500)
  } else {
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata,
      user_metadata: { name: person.name, password_set: false },
    })
    if (error) return fail(error.message, 500)
  }

  return Response.json({
    name: person.name ?? email,
    email,
    password,
    created: !user,
  } satisfies ResetPasswordResult)
}
