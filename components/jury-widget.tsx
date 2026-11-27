"use client"

import { LiquidBackground } from "@/components/liquid-background"
import { MorphingText } from "@/components/morphing-text"
import { Button } from "@/components/untitled/base/buttons/button"
import { addToCalendarFor, type CalendarEvent } from "@/lib/calendar-links"
import { todayIso } from "@/lib/dates"
import { UPCOMING_JURY } from "@/lib/jury"
import { useProjectsStore } from "@/lib/store"
import { cn } from "@/lib/utils"

import { Calendar, Clock } from "@/components/icons"

/** The date panel's picture, in public/, cropped to fill the panel: a grainy
 * black-and-white light gradient. A brand-teal layer in overlay blend tints
 * the midtones teal and keeps the brightest and darkest areas close to white
 * and black. */
const PANEL_IMAGE = "/jury-gradient.jpg"

/** A dancing kitten, keyed off its green screen into an animated WebP with
 * real transparency, in public/. The last step of the date's morph loop.
 * Original GIF by sakesh_sidhu_123; their on-image handle is cropped off. */
const CAT_GIF = "/jury-cat.webp"

/** The upcoming jury as a card: the date large on a brand panel and what to
 * expect beside it. Gone once the day has passed. */
export function JuryWidget({
  compact,
}: {
  /** For a narrow column, such as beside the plan: always stacked, smaller. */
  compact?: boolean
}) {
  const { actor } = useProjectsStore()
  const jury = UPCOMING_JURY
  if (!jury || !actor || todayIso() > jury.date) return null

  // Noon, so the weekday is the same in every time zone.
  const day = new Date(`${jury.date}T12:00:00`)
  const month = day.toLocaleDateString("en-GB", { month: "short" })
  const weekday = day.toLocaleDateString("en-GB", { weekday: "long" })
  // "4", not "04".
  const dayNumber = String(Number(jury.date.slice(8, 10)))
  const year = jury.date.slice(0, 4)

  const [main, ...rest] = jury.format

  // The same event for every calendar, at its exact instants.
  const event: CalendarEvent = {
    title: `PDM ${jury.title}`,
    start: new Date(`${jury.date}T${jury.start}:00${jury.utcOffset}`),
    end: new Date(`${jury.date}T${jury.end}:00${jury.utcOffset}`),
    details: jury.format.join("\n") || undefined,
    location: jury.location,
  }

  return (
    <section
      aria-label="Upcoming jury"
      className={cn(
        "flex flex-col gap-3 rounded-2xl bg-primary p-3 ring-1 ring-secondary ring-inset",
        !compact && "sm:flex-row"
      )}
    >
      {/* The date, centred over the painting. */}
      <div
        className={cn(
          "relative isolate flex flex-col items-center justify-center gap-4 overflow-hidden rounded-xl text-center text-white",
          compact
            ? "min-h-40 p-5"
            : "min-h-44 p-5 sm:min-h-60 sm:w-64 sm:shrink-0 sm:p-6"
        )}
      >
        {/* The gradient, flowing like liquid under the teal. */}
        <LiquidBackground src={PANEL_IMAGE} />
        <span
          aria-hidden
          className="absolute inset-0 bg-brand-solid mix-blend-overlay"
        />
        {/* The date melts from one step to the next, on a loop: "Dec 4" in
          the yellow display face, "Friday 2026" in the body face, then the
          dancing kitten. With reduced motion the three simply stack. */}
        <MorphingText
          label={`${weekday} ${dayNumber} ${month} ${year}`}
          holdSeconds={3.5}
          className={cn("relative w-full", compact ? "h-16" : "h-16 sm:h-24")}
          phrases={[
            {
              text: `${month} ${dayNumber}`,
              className: cn(
                "font-heading text-[#FBE158] [font-variation-settings:'EXPO'_0]",
                compact ? "text-[3.25rem]" : "text-[3.5rem] sm:text-[4.5rem]"
              ),
            },
            {
              text: `${weekday} ${year}`,
              className: cn(
                "font-sans text-white/90",
                compact ? "text-[1.75rem]" : "text-[2rem] sm:text-[2.5rem]"
              ),
            },
            {
              // Held for one full loop of the dance (96 frames × 70ms).
              text: "A dancing kitten",
              image: CAT_GIF,
              holdSeconds: 6.7,
              // Bigger than the date's box, overflowing it evenly up and down.
              className: "[&>img]:h-[180%] [&>img]:max-w-none",
            },
          ]}
        />
      </div>

      {/* What to expect. */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col p-2",
          compact ? "gap-2" : "gap-3 sm:p-3"
        )}
      >
        <p className="text-th text-tertiary uppercase">Upcoming jury</p>
        <h2 className="text-title text-foreground">{jury.title}</h2>
        <p className="flex items-center gap-2 text-body-lg text-secondary">
          <Clock className="size-4 shrink-0 text-fg-quaternary" aria-hidden />
          {jury.time}
        </p>
        {main && (
          <div className="border-l-2 border-brand pl-3">
            <p className="text-body-lg text-foreground">{main}</p>
            {rest.map((line) => (
              <p key={line} className="text-body-lg text-tertiary">
                {line}
              </p>
            ))}
          </div>
        )}

        <Button
          color="secondary"
          size="md"
          iconLeading={Calendar}
          className="mt-2 w-full"
          onPress={() =>
            addToCalendarFor(
              actor.person.email,
              event,
              `jury-${jury.date}@pdm-projectgarage`,
              "pdm-final-jury.ics"
            )
          }
        >
          Add to calendar
        </Button>
      </div>
    </section>
  )
}
