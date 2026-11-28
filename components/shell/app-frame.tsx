"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"

import { AnnouncementBanner } from "@/components/announcements"
import { PreviewSwitcher } from "@/components/dev/preview-switcher"
import { PasswordSetupPrompt } from "@/components/password-setup-prompt"
import { ProjectTitlePrompt } from "@/components/project-title-prompt"
import { AppTopbar } from "@/components/shell/app-topbar"
import { LiveNotifications } from "@/components/shell/live-notifications"
import { hasServerSession } from "@/lib/remote"
import { useProjectsStore } from "@/lib/store"

const PUBLIC_ROUTES = [
  "/signin",
  "/get-password",
  "/design-system",
  "/updates",
  "/repository",
  "/submit-project",
  "/dt-slot-bookings",
  // Development only; the page itself answers 404 on the live site.
  "/devcomp",
]
/** Inside a public area, but for the coordinator only. */
const PRIVATE_ROUTES = ["/repository/manage", "/dt-slot-bookings/responses"]

/** The frame around every page, and the gate in front of it.
 *
 * Sign-in is enforced here rather than in each page so there is one place that
 * decides whether a person is allowed to be looking at anything at all. */
export function AppFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { ready, session, signOut } = useProjectsStore()
  const isPrivate = PRIVATE_ROUTES.some((route) => pathname.startsWith(route))
  const isPublic =
    PUBLIC_ROUTES.some((route) => pathname.startsWith(route)) && !isPrivate

  React.useEffect(() => {
    if (ready && !session && !isPublic) router.replace("/signin")
  }, [isPublic, ready, router, session])

  // A tab that remembers a person but holds no server sign-in (an old session,
  // or one that expired) is signed out, so it is never shown data it cannot
  // save.
  React.useEffect(() => {
    if (!ready || !session || session.preview) return // preview
    let cancelled = false
    hasServerSession().then((ok) => {
      if (!ok && !cancelled) signOut()
    })
    return () => {
      cancelled = true
    }
  }, [ready, session, signOut])

  if (!ready) return <BootSkeleton />

  if (!session) {
    if (isPublic) return <>{children}</>
    return <BootSkeleton />
  }

  // Sign-in, the temporary-password page, the project form and the public
  // repository are shared by link, so they never carry the top bar, even in a
  // tab that is already signed in.
  if (
    pathname.startsWith("/signin") ||
    pathname.startsWith("/get-password") ||
    pathname.startsWith("/submit-project") ||
    pathname.startsWith("/dt-slot-bookings") ||
    pathname.startsWith("/devcomp") ||
    (pathname.startsWith("/repository") && !isPrivate)
  )
    return <>{children}</>

  return (
    <div className="flex min-h-svh flex-col">
      <AnnouncementBanner />
      <AppTopbar />
      <LiveNotifications />
      {session.preview && <PreviewSwitcher floating />}
      <PasswordSetupPrompt />
      <ProjectTitlePrompt />
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        <main className="flex min-w-0 flex-1 flex-col gap-6 overflow-x-clip p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}

function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`animate-pulse rounded-md bg-secondary ${className ?? ""}`}
    />
  )
}

function BootSkeleton() {
  return (
    <div className="flex min-h-svh">
      <div className="hidden w-64 shrink-0 flex-col gap-2 border-r border-border p-4 md:flex">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-7 w-full" />
        <Skeleton className="h-7 w-full" />
        <Skeleton className="h-7 w-full" />
      </div>
      <div className="flex-1 p-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-3 h-4 w-96" />
        <Skeleton className="mt-6 h-64 w-full" />
      </div>
    </div>
  )
}
