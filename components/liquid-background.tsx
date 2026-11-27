"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function useReducedMotion() {
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  )
}

/**
 * An image that moves like liquid: an SVG displacement filter pushes its pixels
 * around by a soft noise field, and the noise slowly reshapes itself, so the
 * picture seems to flow in place. Best on soft images such as light gradients.
 *
 * The layer is drawn larger than its parent (`-inset-1/4`), so the warped edges
 * stay out of view. The parent should be `relative overflow-hidden`. With
 * reduced motion the picture is still warped, but it does not move.
 */
export function LiquidBackground({
  src,
  className,
  /** How far, in px, pixels are pushed. Higher is wobblier. */
  strength = 70,
  /** Seconds for one full cycle of the flow. */
  seconds = 16,
}: {
  src: string
  className?: string
  strength?: number
  seconds?: number
}) {
  const reduced = useReducedMotion()
  // useId can contain characters that break `url(#…)`, so keep it to letters
  // and digits.
  const id = `liquid-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`

  return (
    <>
      <svg aria-hidden className="absolute size-0">
        <filter
          id={id}
          x="0"
          y="0"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          {/* Low frequencies make broad, blob-like ripples, not fine grain. */}
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.006 0.009"
            numOctaves={2}
            seed={3}
            result="noise"
          >
            {!reduced && (
              <animate
                attributeName="baseFrequency"
                dur={`${seconds}s`}
                values="0.006 0.009; 0.009 0.005; 0.005 0.008; 0.006 0.009"
                keyTimes="0; 0.33; 0.66; 1"
                calcMode="spline"
                keySplines="0.45 0 0.55 1; 0.45 0 0.55 1; 0.45 0 0.55 1"
                repeatCount="indefinite"
              />
            )}
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale={strength}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
      <span
        aria-hidden
        className={cn("absolute -inset-1/4 bg-cover bg-center", className)}
        style={{ backgroundImage: `url(${src})`, filter: `url(#${id})` }}
      />
    </>
  )
}
