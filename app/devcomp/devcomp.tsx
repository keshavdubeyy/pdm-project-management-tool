"use client"

import * as React from "react"

import {
  MultiProgressForm,
  ProgressForm,
} from "@/components/artefacts/progress-form"
import { SlideoutMenu } from "@/components/untitled/application/slideout-menus/slideout-menu"
import { Button } from "@/components/untitled/base/buttons/button"
import { fail, trackSave, type SaveFailure } from "@/lib/save-status"
import { report, reportSaved, saveFailed } from "@/lib/toast"

/** The workbench. Each section is one component or flow, with controls that
 * force the state you want to look at. Nothing here reads or writes the store
 * or the server: saves are simulated with the real save-status code, so the
 * toasts and inline errors are the ones the app shows.
 *
 * To add a component, add a <Section> below. */

type Outcome = "saved" | SaveFailure

const OUTCOMES: { value: Outcome; label: string }[] = [
  { value: "saved", label: "Saves" },
  { value: "offline", label: "Offline" },
  { value: "signed-out", label: "Sign-in expired" },
  { value: "network", label: "Server unreachable" },
  { value: "timeout", label: "Timed out" },
  { value: "not-set-up", label: "Table missing" },
  { value: "too-large", label: "Too large" },
  { value: "server", label: "Server error" },
]

const DELAYS = [0, 800, 3000]

/** A pretend save that settles after `delay` the way `outcome` says. Tracked
 * like a real one, so `report` and `reportSaved` pick it up. */
function simulateSave(outcome: Outcome, delay: number) {
  const promise = new Promise<ReturnType<typeof fail> | { ok: true }>(
    (resolve) =>
      setTimeout(
        () =>
          resolve(
            outcome === "saved"
              ? { ok: true }
              : fail(outcome, outcome === "server" ? "duplicate key value" : undefined)
          ),
        delay
      )
  )
  return trackSave(promise)
}

export function DevComp() {
  const [outcome, setOutcome] = React.useState<Outcome>("saved")
  const [delay, setDelay] = React.useState(800)

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-10">
      <header className="space-y-2">
        <p className="text-th text-muted-foreground uppercase">
          Development only
        </p>
        <h1 className="text-page text-foreground">Component workbench</h1>
        <p className="max-w-2xl text-body text-muted-foreground">
          Pick what the server should do, then use the components below. Nothing
          is saved anywhere.
        </p>
      </header>

      <div className="sticky top-0 z-10 -mx-4 space-y-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur">
        <Controls label="Server">
          {OUTCOMES.map((o) => (
            <Chip
              key={o.value}
              active={outcome === o.value}
              onClick={() => setOutcome(o.value)}
            >
              {o.label}
            </Chip>
          ))}
        </Controls>
        <Controls label="Takes">
          {DELAYS.map((d) => (
            <Chip key={d} active={delay === d} onClick={() => setDelay(d)}>
              {d === 0 ? "Instant" : `${d / 1000}s`}
            </Chip>
          ))}
        </Controls>
      </div>

      <ButtonsSection />

      <Section
        title="Quick actions"
        hint="Actions that close at once, like ticking a deliverable. The success toast waits for the server; a refusal takes the change back and says why."
      >
        <Button
          size="sm"
          onPress={() => {
            const entry = simulateSave(outcome, delay)
            report({ ok: true }, "Link added")
            void entry.promise.then((r) => {
              if (!r.ok && !entry.claimed)
                saveFailed("Added the document “Wireframes v2”", r.reason)
            })
          }}
        >
          Add a link
        </Button>
        <Button
          size="sm"
          color="secondary"
          onPress={() =>
            report({ ok: false, reason: "This project is not yours to change." })
          }
        >
          Refused before sending
        </Button>
      </Section>

      <Section
        title="Document sheet"
        hint="The Documents tab's add and edit sheet. It stays open while saving, and keeps what was typed if the save fails."
      >
        <SheetDemo
          button="Add document"
          render={(close) => (
            <ProgressForm
              heading="Add document"
              hint="A link to a document your team has gathered."
              confirmLabel="Add document"
              noteLabel="Notes (optional)"
              notePlaceholder="What this is, in a line"
              defaults={{ label: "Wireframes v2", url: "https://figma.com/file/abc" }}
              onSubmit={() => {
                simulateSave(outcome, delay)
                return reportSaved({ ok: true }, "Document added")
              }}
              onDone={close}
            />
          )}
        />
      </Section>

      <Section
        title="Checkpoint submission"
        hint="Submit progress on a checkpoint, with one or more links."
      >
        <SheetDemo
          button="Submit progress"
          render={(close) => (
            <MultiProgressForm
              heading="Submit progress"
              confirmLabel="Submit progress"
              firstLabel="Detailed Project Plan"
              onSubmit={() => {
                simulateSave(outcome, delay)
                return reportSaved({ ok: true }, "Progress uploaded")
              }}
              onDone={close}
            />
          )}
        />
      </Section>

      <Section
        title="Weekly progress messages"
        hint="What the weekly sheet says at each step. The sheet itself needs a real project, so its text is shown here."
      >
        <div className="w-full space-y-2 rounded-lg border border-border p-4">
          <p role="status" className="text-sm text-tertiary">
            Uploading file 2 of 3…
          </p>
          <p role="status" className="text-sm text-tertiary">
            Saving your submission…
          </p>
          <p role="alert" className="text-sm text-error-primary">
            report.pdf could not be uploaded, so week 4 was not submitted.{" "}
            {outcome === "saved" ? fail("network").reason : fail(outcome).reason}
          </p>
          <p role="alert" className="text-sm text-error-primary">
            Week 4 was not submitted.{" "}
            {outcome === "saved" ? fail("signed-out").reason : fail(outcome).reason}
          </p>
        </div>
      </Section>

      <Section title="Every failure toast" hint="One of each, as the app words them.">
        <Button
          size="sm"
          color="secondary"
          onPress={() =>
            OUTCOMES.filter((o) => o.value !== "saved").forEach((o, i) =>
              setTimeout(
                () =>
                  saveFailed(
                    "Added the document “Wireframes v2”",
                    fail(o.value as SaveFailure, "duplicate key value").reason
                  ),
                i * 150
              )
            )
          }
        >
          Show all
        </Button>
      </Section>
    </div>
  )
}

/* ------------------------------------------------------------ buttons */

const BUTTON_COLORS = [
  "primary",
  "secondary",
  "tertiary",
  "link-color",
  "primary-destructive",
  "secondary-destructive",
] as const
const BUTTON_SIZES = ["xs", "sm", "md", "lg"] as const

/** The submit button's loading state on every variant, held on or played
 * through once, so the spinner and its label can be checked side by side. */
function ButtonsSection() {
  const [held, setHeld] = React.useState(false)
  const [clicked, setClicked] = React.useState<string | null>(null)

  const press = (id: string) => {
    setClicked(id)
    setTimeout(() => setClicked((c) => (c === id ? null : c)), 2000)
  }

  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-foreground">
          Buttons: loading after submit
        </h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Click any button to see it load for two seconds, or hold them all in
          the loading state. A submit button keeps its label and shows a
          spinner beside it until the server answers.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip active={held} onClick={() => setHeld((h) => !h)}>
          Hold all loading
        </Chip>
      </div>
      <div className="space-y-3 rounded-lg border border-border p-4">
        {BUTTON_SIZES.map((size) => (
          <div key={size} className="flex flex-wrap items-center gap-3">
            <span className="w-8 text-caption text-muted-foreground">{size}</span>
            {BUTTON_COLORS.map((color) => {
              const id = `${size}-${color}`
              const loading = held || clicked === id
              return (
                <Button
                  key={id}
                  size={size}
                  color={color}
                  isLoading={loading}
                  showTextWhileLoading
                  onPress={() => press(id)}
                >
                  Submit
                </Button>
              )
            })}
          </div>
        ))}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------- pieces */

function Section({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {hint && <p className="max-w-2xl text-sm text-muted-foreground">{hint}</p>}
      </div>
      <div className="flex flex-wrap items-start gap-3">{children}</div>
    </section>
  )
}

function Controls({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-14 text-caption text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "rounded-full bg-foreground px-3 py-1 text-caption text-background"
          : "rounded-full border border-border px-3 py-1 text-caption text-muted-foreground hover:text-foreground"
      }
    >
      {children}
    </button>
  )
}

function SheetDemo({
  button,
  render,
}: {
  button: string
  render: (close: () => void) => React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)
  // A fresh form each time it opens, as in the app.
  const [key, setKey] = React.useState(0)
  return (
    <>
      <Button
        size="sm"
        onPress={() => {
          setKey((k) => k + 1)
          setOpen(true)
        }}
      >
        {button}
      </Button>
      <SlideoutMenu
        isDismissable
        isOpen={open}
        onOpenChange={setOpen}
        className="sm:max-w-xl"
      >
        <React.Fragment key={key}>{render(() => setOpen(false))}</React.Fragment>
      </SlideoutMenu>
    </>
  )
}
