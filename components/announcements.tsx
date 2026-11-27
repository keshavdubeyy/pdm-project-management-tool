"use client"

import * as React from "react"
import Link from "next/link"
import { SITE_ANNOUNCEMENT } from "@/lib/site-announcement"
import { cn } from "@/lib/utils"

/** One fixed line above the top bar, the same for everyone signed in. Its text
 * lives in lib/site-announcement.ts. Nothing is tracked: no read or unread, no
 * dismiss.
 *
 * Centred when it fits. When it does not (a phone), it runs on its own as a
 * ticker: two copies side by side, moved left by one copy's width and looped,
 * so the join never shows. It pauses under a finger or the pointer, and with
 * reduced motion it holds still and can be swiped instead. */
export function AnnouncementBanner() {
  const boxRef = React.useRef<HTMLDivElement>(null)
  const textRef = React.useRef<HTMLSpanElement>(null)
  const [ticker, setTicker] = React.useState<{ width: number } | null>(null)

  React.useEffect(() => {
    const box = boxRef.current
    const span = textRef.current
    if (!box || !span) return
    const measure = () => {
      const width = span.offsetWidth
      setTicker(width > box.clientWidth - 32 ? { width } : null)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  if (!SITE_ANNOUNCEMENT) return null
  const { text, href, linkLabel } = SITE_ANNOUNCEMENT

  const line = (focusable: boolean) => (
    <>
      {text}
      {href && (
        <>
          {" "}
          <Link
            href={href}
            tabIndex={focusable ? undefined : -1}
            className="text-white underline underline-offset-2 hover:no-underline"
          >
            {linkLabel ?? "Read more"}
          </Link>
        </>
      )}
    </>
  )
  // The gap between the end of one copy and the start of the next.
  const GAP = 64
  // About 40 pixels a second: slow enough to read while it moves.
  const seconds = ticker ? (ticker.width + GAP) / 40 : 0

  return (
    <section aria-label="Announcement" className="bg-brand-solid">
      <div
        ref={boxRef}
        className={cn(
          "scrollbar-hide px-4 md:px-6",
          ticker
            ? "overflow-hidden motion-reduce:overflow-x-auto"
            : "overflow-x-auto"
        )}
      >
        <div
          className={cn("flex w-max", ticker ? "banner-ticker" : "mx-auto")}
          style={ticker ? { animationDuration: `${seconds}s` } : undefined}
        >
          <p
            className="py-2.5 text-meta whitespace-nowrap text-white"
            style={ticker ? { paddingRight: GAP } : undefined}
          >
            <span ref={textRef}>{line(true)}</span>
          </p>
          {ticker && (
            <p
              aria-hidden
              className="py-2.5 text-meta whitespace-nowrap text-white motion-reduce:hidden"
              style={{ paddingRight: GAP }}
            >
              {line(false)}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
