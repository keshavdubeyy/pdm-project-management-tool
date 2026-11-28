"use client"

import { toast } from "@/components/untitled/application/notifications/toast"

import { takeSave } from "@/lib/save-status"
import type { ActionResult } from "@/lib/store"

/** Feedback, placed where the user is looking.
 *
 * A toast is for something that happened off-screen or that the view has moved
 * past. When the thing the user changed is visible and changes in front of
 * them, the change is the confirmation and a toast on top of it is noise — so
 * `report` only speaks up when an action was refused.
 *
 * A change shows on screen before the server has it. The success message
 * waits until the server confirms; if the server refuses, the store takes the
 * change back and says why, so a toast never claims a save that did not
 * happen.
 */
export function report(result: ActionResult, success?: string) {
  if (result.ok) {
    const saved = takeSave()
    if (success) {
      if (saved) void saved.then((r) => r.ok && toast({ title: success }))
      else toast({ title: success })
    }
    return result.ok
  }
  refused(result.reason)
  return false
}

/** For forms that should stay open until the server has the change: waits for
 * it, and returns the reason it failed so the form can show it in place and
 * keep what the person typed. Resolves to null once it is saved. */
export async function reportSaved(
  result: ActionResult,
  success?: string
): Promise<string | null> {
  if (!result.ok) return result.reason
  const saved = takeSave({ claim: true })
  const outcome = saved ? await saved : { ok: true as const }
  if (!outcome.ok) return outcome.reason
  if (success) toast({ title: success })
  return null
}

/** A change the server refused, already taken back off the screen. `what` is
 * the activity log's summary of it, such as "Added the document “Report”". */
export function saveFailed(what: string | undefined, reason: string) {
  toast({
    title: what ? `Not saved: ${what}` : "Your last change was not saved",
    description: reason,
    tone: "error",
  })
}

function refused(reason: string) {
  toast({
    title: "That did not go through",
    description: reason,
    tone: "error",
  })
}

export function say(title: string, description?: string) {
  toast({ title, description })
}
