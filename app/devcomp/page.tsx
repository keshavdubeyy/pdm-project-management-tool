import { notFound } from "next/navigation"

import { DevComp } from "./devcomp"

/** A workbench for how components look and behave, development only. Every
 * state can be triggered here without breaking the network or the database.
 * The live site answers 404. */
export default function DevCompPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <DevComp />
}
