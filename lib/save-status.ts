"use client"

/** Whether a change reached the server, and if not, why.
 *
 * The store shows a change on screen at once and sends it in the background.
 * Each send is tracked here so the screen can say what really happened: a
 * success toast only once the server has the change, and a plain reason when
 * it does not (offline, signed out, server down), with the change taken back
 * off the screen so nobody believes it was saved. */

export type SaveFailure =
  | "offline"
  | "signed-out"
  | "timeout"
  | "network"
  | "not-set-up"
  | "too-large"
  | "server"

export type SaveError = { ok: false; kind: SaveFailure; reason: string }
export type SaveResult = { ok: true } | SaveError

export const SAVED: SaveResult = { ok: true }

type Entry = {
  promise: Promise<SaveResult>
  /** A form is waiting on this save and will tell the person itself. */
  claimed: boolean
}

let current: Entry | null = null
let pending = 0

/** Called by the store as it starts a send. The entry stays "current" only
 * until the code that triggered it has finished running, so `takeSave` called
 * right after an action finds that action's save and never an older one. */
export function trackSave(promise: Promise<SaveResult>): Entry {
  const entry: Entry = { promise, claimed: false }
  current = entry
  pending += 1
  queueMicrotask(() => {
    if (current === entry) current = null
  })
  void promise.finally(() => {
    pending -= 1
  })
  return entry
}

/** The save the action just called started, if it started one. Marks it as
 * handled by the caller, so the store does not toast its failure as well. */
export function takeSave(opts?: { claim?: boolean }): Promise<SaveResult> | null {
  const entry = current
  current = null
  if (!entry) return null
  if (opts?.claim) entry.claimed = true
  return entry.promise
}

/** Saves still on their way. Closing the tab now would lose them. */
export function hasPendingSaves() {
  return pending > 0
}

/** Turns whatever the server or the browser said into words a student can act
 * on. Supabase reports a failed fetch as an error object rather than throwing,
 * so both shapes come through here. */
export function explainSaveError(error: unknown): SaveError {
  if (typeof navigator !== "undefined" && navigator.onLine === false)
    return fail("offline")

  const e = (error ?? {}) as {
    code?: string
    message?: string
    status?: number
    statusCode?: string | number
    name?: string
  }
  const code = String(e.code ?? "")
  const message = String(e.message ?? error ?? "")
  const status = Number(e.status ?? e.statusCode ?? 0)

  if (e.name === "TimeoutError" || /timed? ?out/i.test(message))
    return fail("timeout")
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(message))
    return fail("network")
  if (
    code === "42501" ||
    code === "PGRST301" ||
    code === "PGRST302" ||
    status === 401 ||
    status === 403 ||
    /row-level security|jwt|not authenticated|unauthorized/i.test(message)
  )
    return fail("signed-out")
  if (code === "42P01" || code === "PGRST205" || /does not exist|not find the table|bucket not found/i.test(message))
    return fail("not-set-up")
  if (status === 413 || /too large|exceeded the maximum/i.test(message))
    return fail("too-large")
  return fail("server", message)
}

const REASONS: Record<SaveFailure, string> = {
  offline: "You are offline. Reconnect to the internet and try again.",
  "signed-out":
    "Your sign-in has expired. Sign out, sign in again, then redo this.",
  timeout:
    "The server took too long to answer. Check your connection and try again.",
  network:
    "Could not reach the server. Check your connection and try again.",
  "not-set-up":
    "The server is not set up to store this yet. Tell the coordinator.",
  "too-large": "This is too large to save.",
  server: "The server could not save this. Try again in a minute.",
}

export function fail(kind: SaveFailure, detail?: string): SaveError {
  const reason =
    kind === "server" && detail
      ? `${REASONS.server} (${detail.slice(0, 120)})`
      : REASONS[kind]
  return { ok: false, kind, reason }
}

/** Rejects a promise that has not settled in time, so a hung request shows up
 * as a timeout instead of a spinner that never stops. */
export function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const error = new Error("Request timed out")
      error.name = "TimeoutError"
      reject(error)
    }, ms)
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      }
    )
  })
}
