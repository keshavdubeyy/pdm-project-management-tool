"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

/** Text that melts from one phrase into the next, in a loop. Adapted from Magic
 * UI's Morphing Text (credit @luis-code): two copies cross-fade with a blur,
 * and an SVG threshold filter turns the blurred overlap into a liquid merge.
 *
 * Changed here: each phrase can carry its own classes (size, face, colour)
 * and its own hold, a phrase can be a picture instead of words, and with
 * reduced motion it does not move at all: the phrases are simply stacked. */

export type MorphPhrase = {
  /** The words, or, for a picture, what it shows (used as its key). */
  text: string
  className?: string
  /** Show this picture (a path in public/) instead of the text. It fills the
   * box's height. */
  image?: string
  /** Seconds to hold this phrase before morphing on; the default otherwise. */
  holdSeconds?: number
}

/** The picture inside a phrase's span. */
const IMAGE_CLASS = "h-full w-auto object-contain"

/** One id for the filter, shared by every instance: it is the same filter. */
const FILTER_ID = "morphing-text-threshold"
/** The liquid merge: the threshold over a slight blur. Only while morphing. */
const MELT = `url(#${FILTER_ID}) blur(0.6px)`

function useMorph(
  phrases: MorphPhrase[],
  morphSeconds: number,
  holdSeconds: number,
  enabled: boolean
) {
  const a = React.useRef<HTMLSpanElement>(null)
  const b = React.useRef<HTMLSpanElement>(null)
  // The layer the melt filter goes on, only while a morph is running, so
  // the text is perfectly sharp while it holds.
  const layer = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!enabled || phrases.length < 2) return
    let index = 0
    let morph = 0
    const holdFor = (i: number) =>
      phrases[i % phrases.length].holdSeconds ?? holdSeconds
    let cooldown = holdFor(0)

    // Fetch the pictures now, so one is ready before its first morph.
    for (const p of phrases) if (p.image) new Image().src = p.image
    let last = performance.now()
    let frame = 0

    const place = (el: HTMLSpanElement, i: number) => {
      const phrase = phrases[i % phrases.length]
      const key = phrase.image ?? phrase.text
      if (el.dataset.key !== key) {
        el.dataset.key = key
        if (phrase.image) {
          const img = document.createElement("img")
          img.src = phrase.image
          img.alt = ""
          img.className = IMAGE_CLASS
          el.replaceChildren(img)
        } else {
          el.textContent = phrase.text
        }
      }
      const cls = cn(BASE, phrase.className)
      if (el.className !== cls) el.className = cls
    }

    const show = (fraction: number) => {
      const [one, two] = [a.current, b.current]
      if (!one || !two) return
      place(one, index)
      place(two, index + 1)
      if (layer.current) layer.current.style.filter = MELT
      two.style.filter = `blur(${Math.min(8 / fraction - 8, 100)}px)`
      two.style.opacity = `${Math.pow(fraction, 0.4) * 100}%`
      const inverse = 1 - fraction
      one.style.filter = `blur(${Math.min(8 / inverse - 8, 100)}px)`
      one.style.opacity = `${Math.pow(inverse, 0.4) * 100}%`
    }

    const rest = () => {
      const [one, two] = [a.current, b.current]
      if (!one || !two) return
      place(one, index)
      place(two, index + 1)
      if (layer.current) layer.current.style.filter = "none"
      one.style.filter = "none"
      one.style.opacity = "100%"
      two.style.filter = "none"
      two.style.opacity = "0%"
    }

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = (now - last) / 1000
      last = now
      cooldown -= dt
      if (cooldown > 0) {
        morph = 0
        rest()
        return
      }
      morph -= cooldown
      cooldown = 0
      let fraction = morph / morphSeconds
      if (fraction >= 1) {
        fraction = 1
        index++
        cooldown = holdFor(index)
        rest()
        return
      }
      show(fraction)
    }

    rest()
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phrases, morphSeconds, holdSeconds, enabled])

  return { a, b, layer }
}

/** Every phrase sits centred over the same box. */
const BASE =
  "absolute inset-0 flex items-center justify-center leading-none whitespace-nowrap"

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false)
  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])
  return reduced
}

/** A phrase's content: its picture or its words. */
function PhraseContent({ phrase }: { phrase: MorphPhrase }) {
  if (!phrase.image) return phrase.text
  // eslint-disable-next-line @next/next/no-img-element -- an animated WebP, shown as is
  return <img src={phrase.image} alt="" className={IMAGE_CLASS} />
}

export function MorphingText({
  phrases,
  className,
  morphSeconds = 1.2,
  holdSeconds = 2.5,
  label,
}: {
  phrases: MorphPhrase[]
  /** The box: give it a height, since the phrases are laid over each other. */
  className?: string
  morphSeconds?: number
  holdSeconds?: number
  /** What a screen reader hears instead of the moving text. */
  label?: string
}) {
  const reduced = useReducedMotion()
  const { a, b, layer } = useMorph(phrases, morphSeconds, holdSeconds, !reduced)
  const spoken = label ?? phrases.map((p) => p.text).join(", ")

  if (reduced || phrases.length < 2) {
    return (
      <div
        className={cn("flex flex-col items-center gap-1", className, "h-auto")}
      >
        {phrases.map((p) => (
          <span
            key={p.text}
            className={cn("leading-none", p.image && "h-20", p.className)}
          >
            <PhraseContent phrase={p} />
          </span>
        ))}
      </div>
    )
  }

  return (
    <div role="img" aria-label={spoken} className={cn("relative", className)}>
      <div aria-hidden ref={layer} className="absolute inset-0">
        <span
          ref={a}
          data-key={phrases[0].image ?? phrases[0].text}
          className={cn(BASE, phrases[0].className)}
        >
          <PhraseContent phrase={phrases[0]} />
        </span>
        <span
          ref={b}
          data-key={phrases[1].image ?? phrases[1].text}
          className={cn(BASE, phrases[1].className)}
          style={{ opacity: 0 }}
        >
          <PhraseContent phrase={phrases[1]} />
        </span>
      </div>
      <svg aria-hidden className="fixed size-0">
        <defs>
          {/* A wide region, so a phrase drawn bigger than the box (such as a
            picture) is not clipped while it melts. */}
          <filter id={FILTER_ID} x="-50%" y="-50%" width="200%" height="200%">
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="1 0 0 0 0
                      0 1 0 0 0
                      0 0 1 0 0
                      0 0 0 255 -140"
            />
          </filter>
        </defs>
      </svg>
    </div>
  )
}
