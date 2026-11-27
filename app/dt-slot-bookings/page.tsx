"use client"

import * as React from "react"
import { Calendar, CheckCircle, Download01, Mail01 } from "@/components/icons"

import { Button } from "@/components/untitled/base/buttons/button"
import { Input } from "@/components/untitled/base/input/input"
import { NativeSelect } from "@/components/untitled/base/select/select-native"
import {
  DT_DAYS,
  DT_SLOTS,
  dtGoogleCalendarUrl,
  dtSlotIcs,
  dtSlotLabel,
} from "@/lib/dt-slots"
import { cn } from "@/lib/utils"

/** Temporary, public form for Design Thinking viva slots. No sign-in: a
 * student picks their name and their roll number fills in. Students only ever see
 * seat counts. Bookings land in Supabase (dt_bookings); see
 * supabase/dt-slot-bookings.sql for the views the TA reads. */

type Info = {
  open: boolean
  capacity: number
  students: { name: string; roll: string }[]
  taken: Record<string, number>
}

type Step = "identify" | "pick" | "done"

type Result = {
  slot: string | null
  emailed?: string | null
  emailError?: string | null
}

async function post(payload: Record<string, string>) {
  const response = await fetch("/api/dt-slot-bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const body = await response.json().catch(() => ({}))
  return { ok: response.ok, body }
}

export default function DtSlotBookingsPage() {
  const [info, setInfo] = React.useState<Info | null>(null)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [step, setStep] = React.useState<Step>("identify")
  const [name, setName] = React.useState("")
  const [roll, setRoll] = React.useState("")
  const [booked, setBooked] = React.useState<string | null>(null)
  const [day, setDay] = React.useState<string>(DT_DAYS[0].id)
  const [slot, setSlot] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [email, setEmail] = React.useState("")
  const [emailed, setEmailed] = React.useState<string | null>(null)
  const [emailError, setEmailError] = React.useState<string | null>(null)
  const [sending, setSending] = React.useState(false)

  const load = React.useCallback(async () => {
    try {
      const response = await fetch("/api/dt-slot-bookings", { cache: "no-store" })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error)
      setInfo(body as Info)
      setLoadError(null)
    } catch (e) {
      setLoadError(
        e instanceof Error && e.message ? e.message : "Could not load the slots. Refresh the page."
      )
    }
  }, [])

  // Seat counts stay fresh while the page is open.
  React.useEffect(() => {
    const first = setTimeout(load, 0)
    const timer = setInterval(load, 15_000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [load])

  const setTaken = (taken?: Record<string, number>) => {
    if (taken) setInfo((prev) => (prev ? { ...prev, taken } : prev))
  }

  const run = async (payload: Record<string, string>) => {
    setBusy(true)
    setError(null)
    try {
      const { ok, body } = await post({ name, roll, ...payload })
      setTaken(body.taken)
      if (!ok) {
        setError(body.error ?? "Something went wrong. Try again.")
        return null
      }
      return body as Result
    } catch {
      setError("Could not reach the server. Try again.")
      return null
    } finally {
      setBusy(false)
    }
  }

  const identify = async (event: React.FormEvent) => {
    event.preventDefault()
    const result = await run({ action: "lookup" })
    if (!result) return
    setBooked(result.slot)
    setStep(result.slot ? "done" : "pick")
  }

  const book = async () => {
    if (!slot) return
    const result = await run({ action: "book", slot, email: email.trim() })
    if (!result) {
      setSlot(null)
      return
    }
    setBooked(result.slot)
    setEmailed(result.emailed ?? null)
    setEmailError(result.emailError ?? null)
    setStep("done")
  }

  const sendEmail = async (event: React.FormEvent) => {
    event.preventDefault()
    setSending(true)
    setEmailError(null)
    try {
      const { ok, body } = await post({ action: "email", name, roll, email: email.trim() })
      if (!ok) setEmailError(body.error ?? "Couldn't send the email.")
      else if (body.emailError) setEmailError(body.emailError)
      else setEmailed(body.emailed ?? email.trim())
    } catch {
      setEmailError("Could not reach the server. Try again.")
    } finally {
      setSending(false)
    }
  }

  const downloadIcs = () => {
    if (!booked) return
    const blob = new Blob([dtSlotIcs(booked, roll)], { type: "text/calendar" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "design-thinking-viva.ics"
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  /** Back from picking a time to the name list. Only before booking: a
   * booking is final. */
  const back = () => {
    setStep("identify")
    setName("")
    setRoll("")
    setSlot(null)
    setError(null)
  }

  const capacity = info?.capacity ?? 5
  const left = (id: string) => capacity - (info?.taken[id] ?? 0)
  const dayLeft = (dayId: string) =>
    DT_SLOTS.filter((s) => s.day === dayId).reduce((n, s) => n + left(s.id), 0)
  const dayCapacity = (dayId: string) =>
    DT_SLOTS.filter((s) => s.day === dayId).length * capacity

  const open = info?.open ?? true

  return (
    <div className="flex min-h-svh flex-col items-center bg-background px-4 py-12 sm:justify-center sm:px-6">
      <div className="w-full max-w-md">
        <div className="text-center">
          <p className="text-th text-muted-foreground uppercase">Design Thinking</p>
          <h1 className="mt-2 text-page text-foreground">Book your viva slot</h1>
          <p className="mt-2 text-body text-muted-foreground">
            Five students report together in each slot. Each viva takes 6–10 minutes.
          </p>
        </div>

        {loadError && !info ? (
          <p role="alert" className="mt-8 text-center text-meta text-destructive">
            {loadError}
          </p>
        ) : !info ? (
          <p className="mt-8 text-center text-meta text-muted-foreground">Loading slots…</p>
        ) : step === "identify" ? (
          <form onSubmit={identify} className="mt-8 space-y-5">
            {!open && (
              <p className="rounded-lg border border-secondary p-3 text-meta text-muted-foreground">
                Bookings are closed. You can still look up your slot below.
              </p>
            )}
            <NativeSelect
              label="Your name"
              size="md"
              value={name}
              onChange={(e) => {
                const picked = e.target.value
                setName(picked)
                setRoll(info.students.find((s) => s.name === picked)?.roll ?? "")
                setError(null)
              }}
              options={[
                { label: "Select your name", value: "" },
                ...info.students.map((s) => ({ label: s.name, value: s.name })),
              ]}
            />
            <Input
              label="Roll number"
              size="md"
              isReadOnly
              placeholder="Filled in when you pick your name"
              value={roll}
              onChange={setRoll}
            />
            {error && (
              <p role="alert" className="text-meta text-destructive">
                {error}
              </p>
            )}
            <Button
              type="submit"
              size="lg"
              className="w-full"
              isDisabled={!name || !roll.trim()}
              isLoading={busy}
            >
              Continue
            </Button>
          </form>
        ) : step === "pick" ? (
          <div className="mt-8 space-y-6">
            <p className="text-body text-foreground">
              Hi {name.split(" ")[0]}. Pick a date and time.
            </p>

            <fieldset>
              <legend className="mb-2 text-meta font-medium text-foreground">Date</legend>
              <div className="grid grid-cols-2 gap-2">
                {DT_DAYS.map((d) => (
                  <Choice
                    key={d.id}
                    selected={day === d.id}
                    onClick={() => {
                      setDay(d.id)
                      setSlot(null)
                    }}
                    title={d.label}
                    detail={`${dayLeft(d.id)} of ${dayCapacity(d.id)} seats left`}
                  />
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-meta font-medium text-foreground">Time</legend>
              <div className="grid grid-cols-3 gap-2">
                {DT_SLOTS.filter((s) => s.day === day).map((s) => {
                  const seats = left(s.id)
                  const full = seats <= 0
                  return (
                    <Choice
                      key={s.id}
                      selected={slot === s.id}
                      disabled={full || !open}
                      onClick={() => setSlot(s.id)}
                      title={s.time}
                      detail={full ? "Full" : `${seats} of ${capacity} left`}
                    />
                  )
                })}
              </div>
            </fieldset>

            <Input
              label="Email for confirmation (optional)"
              type="email"
              size="md"
              autoComplete="email"
              placeholder="name.surname@students.iiit.ac.in"
              hint="We’ll email your slot with a calendar invite."
              value={email}
              onChange={setEmail}
            />

            {error && (
              <p role="alert" className="text-meta text-destructive">
                {error}
              </p>
            )}

            <p className="rounded-lg border border-secondary bg-secondary px-3 py-2.5 text-meta text-foreground">
              Bookings are final. Once you book, you can’t change or cancel your slot here.
            </p>

            <div className="space-y-3">
              <Button
                size="lg"
                className="w-full"
                isDisabled={!slot || !open}
                isLoading={busy}
                onPress={book}
              >
                {slot ? `Book ${dtSlotLabel(slot)}` : "Book slot"}
              </Button>
              <Button
                size="lg"
                color="secondary"
                className="w-full"
                onPress={back}
              >
                Back
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            <div className="rounded-lg border border-secondary p-5 text-center">
              <CheckCircle aria-hidden className="mx-auto size-8 text-fg-success-primary" />
              <p className="mt-3 text-meta text-muted-foreground">{name}, you’re booked for</p>
              <p className="mt-1 text-title text-foreground">{booked && dtSlotLabel(booked)}</p>
              <p className="mt-3 text-meta text-muted-foreground">
                Please arrive a few minutes before your slot starts.
              </p>
            </div>

            {booked && (
              <div className="space-y-3 rounded-lg border border-secondary p-4">
                <p className="text-meta font-medium text-foreground">Add to your calendar</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="md"
                    color="secondary"
                    iconLeading={Calendar}
                    href={dtGoogleCalendarUrl(booked)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Google
                  </Button>
                  <Button size="md" color="secondary" iconLeading={Download01} onPress={downloadIcs}>
                    Apple / Outlook
                  </Button>
                </div>

                <div className="border-t border-secondary pt-3">
                  {emailed ? (
                    <p className="flex items-center gap-2 text-meta text-foreground">
                      <Mail01 aria-hidden className="size-4 shrink-0 text-fg-success-primary" />
                      <span>
                        Confirmation sent to <strong className="break-all">{emailed}</strong>
                      </span>
                    </p>
                  ) : (
                    <form onSubmit={sendEmail} className="space-y-2">
                      <Input
                        label="Email me a confirmation"
                        type="email"
                        size="md"
                        autoComplete="email"
                        placeholder="name.surname@students.iiit.ac.in"
                        value={email}
                        onChange={setEmail}
                      />
                      {emailError && (
                        <p role="alert" className="text-meta text-destructive">
                          {emailError}
                        </p>
                      )}
                      <Button
                        type="submit"
                        size="md"
                        color="secondary"
                        className="w-full"
                        iconLeading={Mail01}
                        isDisabled={!email.trim()}
                        isLoading={sending}
                      >
                        Send confirmation
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="text-meta text-destructive">
                {error}
              </p>
            )}
            <p className="text-center text-meta text-muted-foreground">
              Your slot is final. If something is wrong, contact the TA.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function Choice({
  selected,
  disabled,
  onClick,
  title,
  detail,
}: {
  selected: boolean
  disabled?: boolean
  onClick: () => void
  title: string
  detail: string
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "relative rounded-lg border px-3 py-2.5 text-left transition-colors duration-100",
        "focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none",
        "disabled:cursor-not-allowed disabled:opacity-50",
        selected
          ? "border-brand bg-brand-primary_alt ring-1 ring-brand"
          : "border-secondary bg-primary enabled:hover:bg-secondary"
      )}
    >
      {selected && (
        <CheckCircle
          aria-hidden
          className="absolute top-2 right-2 size-4 text-fg-brand-primary"
        />
      )}
      <span className="block pr-5 text-meta font-semibold text-foreground">{title}</span>
      <span
        className={cn(
          "block text-caption",
          selected ? "font-medium text-brand-secondary" : "text-muted-foreground"
        )}
      >
        {detail}
      </span>
    </button>
  )
}
