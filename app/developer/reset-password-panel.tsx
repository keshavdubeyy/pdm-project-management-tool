"use client"

import * as React from "react"

import { Button } from "@/components/untitled/base/buttons/button"
import { Input } from "@/components/untitled/base/input/input"
import type { DeveloperPerson } from "@/app/api/developer/route"
import type { ResetPasswordResult } from "@/app/api/developer/reset-password/route"
import { createClient } from "@/utils/supabase/client"

const MAX_MATCHES = 8

/** Find someone by name or email and give them a new temporary password.
 *
 * The search runs over the people the page already loaded; only the reset
 * itself goes to the server. Each password is shown here once and not stored. */
export function ResetPasswordPanel({ people }: { people: DeveloperPerson[] }) {
  const [query, setQuery] = React.useState("")
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [issued, setIssued] = React.useState<ResetPasswordResult[]>([])
  const [copied, setCopied] = React.useState<string | null>(null)

  const q = query.trim().toLowerCase()
  const matches = q
    ? people
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.email.toLowerCase().includes(q)
        )
        .slice(0, MAX_MATCHES)
    : []

  const reset = async (p: DeveloperPerson) => {
    if (busyId) return
    if (
      !window.confirm(
        `Give ${p.name} (${p.email}) a new temporary password? Their current password stops working right away.`
      )
    )
      return
    setBusyId(p.personId)
    setError(null)
    try {
      const { data } = await createClient().auth.getSession()
      const res = await fetch("/api/developer/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authorization: `Bearer ${data.session?.access_token ?? ""}`,
        },
        body: JSON.stringify({ personId: p.personId }),
      })
      const body = await res.json()
      if (!res.ok) setError(body.error ?? "Something went wrong.")
      else {
        setIssued((list) => [
          body as ResetPasswordResult,
          ...list.filter((i) => i.email !== body.email),
        ])
        setQuery("")
      }
    } catch {
      setError("Could not reach the server.")
    }
    setBusyId(null)
  }

  const copy = async (i: ResetPasswordResult) => {
    try {
      await navigator.clipboard.writeText(
        `Email: ${i.email}\nTemporary password: ${i.password}`
      )
      setCopied(i.email)
    } catch {
      /* it is on screen to copy by hand */
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-border p-4">
      <div>
        <h2 className="text-sm font-semibold">Reset a password</h2>
        <p className="text-caption text-muted-foreground">
          Search by name or email, then generate a temporary password. They will
          be asked to choose their own after signing in. Nothing is emailed.
        </p>
      </div>

      <div className="max-w-md">
        <Input
          aria-label="Name or email"
          size="md"
          placeholder="Name or email"
          value={query}
          onChange={setQuery}
        />
      </div>

      {q && matches.length === 0 ? (
        <p className="text-caption text-muted-foreground">No one matches.</p>
      ) : null}

      {matches.length > 0 ? (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {matches.map((p) => (
            <li
              key={p.personId}
              className="flex flex-wrap items-center justify-between gap-3 px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">{p.name}</p>
                <p className="truncate text-caption text-muted-foreground">
                  {p.roles.join(", ")} · {p.email}
                  {p.hasAccount ? "" : " · no account yet"}
                </p>
              </div>
              <Button
                size="sm"
                color="secondary"
                isLoading={busyId === p.personId}
                isDisabled={Boolean(busyId) || !p.email}
                onPress={() => reset(p)}
              >
                Generate temporary password
              </Button>
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-error-primary">
          {error}
        </p>
      ) : null}

      {issued.length > 0 ? (
        <div className="space-y-2">
          <p className="text-caption text-muted-foreground">
            Shown only until you leave this page. Copy them now.
          </p>
          {issued.map((i) => (
            <div
              key={i.email}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {i.name}
                  {i.created ? (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      · account created
                    </span>
                  ) : null}
                </p>
                <p className="truncate text-caption text-muted-foreground">
                  {i.email}
                </p>
                <p className="font-mono text-sm break-all select-all">
                  {i.password}
                </p>
              </div>
              <Button size="sm" color="secondary" onPress={() => copy(i)}>
                {copied === i.email ? "Copied" : "Copy email + password"}
              </Button>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  )
}
