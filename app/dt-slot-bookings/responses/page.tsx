"use client"

import * as React from "react"
import Link from "next/link"
import { Copy01, Download01, LinkExternal01, XClose } from "@/components/icons"

import { Button } from "@/components/untitled/base/buttons/button"
import { DT_DAYS, DT_SLOTS, dtSlotLabel } from "@/lib/dt-slots"
import { createClient } from "@/utils/supabase/client"

/** The TA's view of the Design Thinking viva form: who is in which slot, who
 * hasn't booked, a CSV and a WhatsApp-ready list. Coordinators and the TA only;
 * the API checks. */

type Person = { roll: string; name: string }
type Data = {
  slots: { id: string; students: (Person & { bookedAt: string })[] }[]
  notBooked: Person[]
  total: number
}

async function call(path: string, init?: RequestInit) {
  const { data } = await createClient().auth.getSession()
  return fetch(path, {
    ...init,
    cache: "no-store",
    headers: { authorization: `Bearer ${data.session?.access_token ?? ""}` },
  })
}

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)

export default function DtResponsesPage() {
  const [data, setData] = React.useState<Data | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [copied, setCopied] = React.useState(false)

  const load = React.useCallback(async () => {
    try {
      const response = await call("/api/dt-slot-bookings/responses")
      const body = await response.json()
      if (!response.ok) setError(body.error ?? "Could not load responses.")
      else {
        setData(body as Data)
        setError(null)
      }
    } catch {
      setError("Could not reach the server.")
    }
  }, [])

  React.useEffect(() => {
    const first = setTimeout(load, 0)
    const timer = setInterval(load, 15_000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [load])

  const remove = async (person: Person) => {
    if (!window.confirm(`Remove ${person.name}'s booking? They can then book again.`)) return
    const response = await call(
      `/api/dt-slot-bookings/responses?roll=${encodeURIComponent(person.roll)}`,
      { method: "DELETE" }
    )
    if (!response.ok) window.alert("That did not go through. Try again.")
    await load()
  }

  const downloadCsv = () => {
    if (!data) return
    const rows = [["Day", "Time", "Name", "Roll number", "Booked at"]]
    for (const slot of data.slots) {
      const s = DT_SLOTS.find((x) => x.id === slot.id)!
      const day = DT_DAYS.find((d) => d.id === s.day)!.label
      for (const p of slot.students) {
        rows.push([day, s.time, p.name, p.roll, new Date(p.bookedAt).toLocaleString("en-IN")])
      }
    }
    for (const p of data.notBooked) rows.push(["Not booked", "", p.name, p.roll, ""])
    const csv = rows.map((r) => r.map(csvCell).join(",")).join("\r\n")
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }))
    const a = document.createElement("a")
    a.href = url
    a.download = "design-thinking-viva-slots.csv"
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const copyWhatsApp = async () => {
    if (!data) return
    const lines = ["*Design Thinking viva slots*"]
    for (const day of DT_DAYS) {
      lines.push("", `*${day.label}*`)
      for (const slot of data.slots.filter((s) => s.id.startsWith(day.id))) {
        const time = DT_SLOTS.find((s) => s.id === slot.id)!.time
        const names = slot.students.map((p) => p.name).join(", ")
        lines.push(`${time}: ${names || "–"}`)
      }
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.alert("Couldn't copy. Use the CSV instead.")
    }
  }

  const booked = data ? data.total - data.notBooked.length : 0

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <header>
          <p className="text-th text-muted-foreground uppercase">Design Thinking · TA view</p>
          <h1 className="mt-1 text-page text-foreground">Viva slot responses</h1>
          {data && (
            <p className="mt-1 text-body text-muted-foreground">
              {booked} of {data.total} booked · updates every 15 seconds
            </p>
          )}
        </header>
        <div className="flex flex-wrap gap-2">
          <Button color="secondary" iconLeading={Download01} onPress={downloadCsv} isDisabled={!data}>
            Download CSV
          </Button>
          <Button color="secondary" iconLeading={Copy01} onPress={copyWhatsApp} isDisabled={!data}>
            {copied ? "Copied" : "Copy for WhatsApp"}
          </Button>
          <Link href="/dt-slot-bookings" target="_blank">
            <Button color="secondary" iconTrailing={LinkExternal01}>
              Open form
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-6 text-meta text-destructive">
          {error}
        </p>
      )}
      {!data && !error && <p className="mt-6 text-meta text-muted-foreground">Loading…</p>}

      {data && (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_16rem]">
          <div className="space-y-8">
            {DT_DAYS.map((day) => (
              <section key={day.id}>
                <h2 className="text-section text-foreground">{day.label}</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {data.slots
                    .filter((s) => s.id.startsWith(day.id))
                    .map((slot) => (
                      <div key={slot.id} className="rounded-lg border border-secondary">
                        <div className="flex items-baseline justify-between border-b border-secondary px-3 py-2">
                          <span className="text-meta font-semibold text-foreground">
                            {DT_SLOTS.find((s) => s.id === slot.id)!.time}
                          </span>
                          <span className="text-caption text-muted-foreground">
                            {slot.students.length} / 5
                          </span>
                        </div>
                        {slot.students.length === 0 ? (
                          <p className="px-3 py-3 text-caption text-muted-foreground">No one yet</p>
                        ) : (
                          <ul className="divide-y divide-secondary">
                            {slot.students.map((p) => (
                              <li key={p.roll} className="flex items-center gap-2 px-3 py-2">
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-meta text-foreground">{p.name}</p>
                                  <p className="text-caption text-muted-foreground">{p.roll}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => remove(p)}
                                  aria-label={`Remove ${p.name} from ${dtSlotLabel(slot.id)}`}
                                  title="Remove booking"
                                  className="rounded-md p-1 text-fg-quaternary hover:bg-secondary hover:text-fg-error-primary"
                                >
                                  <XClose className="size-4" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                </div>
              </section>
            ))}
          </div>

          <aside>
            <h2 className="text-section text-foreground">
              Not booked yet <span className="text-muted-foreground">({data.notBooked.length})</span>
            </h2>
            {data.notBooked.length === 0 ? (
              <p className="mt-3 text-meta text-muted-foreground">Everyone has booked.</p>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {data.notBooked.map((p) => (
                  <li key={p.roll} className="text-meta text-foreground">
                    {p.name} <span className="text-caption text-muted-foreground">{p.roll}</span>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}
