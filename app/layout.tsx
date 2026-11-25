import type { Metadata } from "next"
import localFont from "next/font/local"

import "./globals.css"
import { AppFrame } from "@/components/shell/app-frame"
import { RouterProvider } from "@/components/router-provider"
import { ScrollbarReveal } from "@/components/scrollbar-reveal"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/untitled/application/notifications/toast"
import { ProjectsProvider } from "@/lib/store"
import { cn } from "@/lib/utils"

/**
 * One face for the whole interface. ABC Oracle variable: a weight axis (50–1000)
 * and a slant axis (0 to -13deg), so one file serves every weight and italics.
 */
const oracle = localFont({
  src: [
    {
      path: "./fonts/ABCOracleVariable-Trial.ttf",
      weight: "50 1000",
      style: "oblique 0deg 13deg",
    },
  ],
  variable: "--font-oracle",
  display: "swap",
})

/**
 * Display face for the heading styles (page, stat, title, section). Exposure has
 * one weight and an "exposure" axis, EXPO, from -100 to 100 (default 0).
 */
const exposure = localFont({
  src: [
    { path: "./fonts/ExposureTrialVAR.ttf", weight: "400", style: "normal" },
    {
      path: "./fonts/ExposureTrialVAR-Italic.ttf",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-exposure",
  display: "swap",
})

export const metadata: Metadata = {
  title: "PDM ProjectGarage",
  description:
    "Milestones, reviews, meetings and announcements for the PDM final project at IIIT Hyderabad.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("font-sans antialiased", oracle.variable, exposure.variable)}
    >
      <body>
        <ThemeProvider>
          <ProjectsProvider>
            <RouterProvider>
              <AppFrame>{children}</AppFrame>
            </RouterProvider>
          </ProjectsProvider>
          <Toaster />
          <ScrollbarReveal />
        </ThemeProvider>
      </body>
    </html>
  )
}
