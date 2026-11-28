"use client"

import * as React from "react"
import { Button } from "@/components/untitled/base/buttons/button"
import { Input } from "@/components/untitled/base/input/input"
import {
  detectService,
  guessLabel,
  isValidUrl,
  SERVICE_META,
} from "@/lib/links"
import { useProjectsStore } from "@/lib/store"
import { reportSaved } from "@/lib/toast"
import { cn } from "@/lib/utils"

import { Plus } from "@/components/icons"

/** Paste a link, get a labelled artefact.
 *
 * The service is recognised from the URL and the title is inferred from it, so
 * the common case is paste-and-add. Nothing is fetched: a private Drive
 * document would refuse the request anyway, and asking for Drive permissions
 * to read a title nobody disputes is a bad trade. */
export function AddArtefact({
  projectId,
  milestoneInstanceId,
  onAdded,
  className,
}: {
  projectId: string
  milestoneInstanceId?: string | null
  onAdded?: () => void
  className?: string
}) {
  const { addArtefact } = useProjectsStore()
  const [url, setUrl] = React.useState("")
  const [label, setLabel] = React.useState("")
  const [touchedLabel, setTouchedLabel] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const valid = isValidUrl(url)
  const service = valid ? detectService(url) : null
  const meta = service ? SERVICE_META[service] : null

  React.useEffect(() => {
    if (!touchedLabel && valid) setLabel(guessLabel(url))
  }, [touchedLabel, url, valid])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!valid || busy) return
    setError(null)
    setBusy(true)
    const result = addArtefact(projectId, {
      url,
      label,
      milestoneInstanceId: milestoneInstanceId ?? null,
    })
    // The fields are only cleared once the server has the link, so a failed
    // save leaves them filled for another try.
    const failed = await reportSaved(result, "Link added")
    setBusy(false)
    if (failed) {
      setError(failed)
      return
    }
    setUrl("")
    setLabel("")
    setTouchedLabel(false)
    onAdded?.()
  }

  return (
    <form onSubmit={submit} className={cn("space-y-3", className)}>
      <div className="space-y-1.5">
        <Input
          label="Link to the work"
          value={url}
          onChange={setUrl}
          placeholder="Paste a Google Doc, Figma file, Miro board or GitHub repo…"
          autoComplete="off"
        />
        {url && !valid && (
          <p className="text-caption text-destructive">
            That does not look like a web address. It should start with https://
          </p>
        )}
        {meta && (
          <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
            <meta.icon className={cn("size-3.5", meta.tint)} />
            Recognised as {meta.label}
            {meta.embeddable && " · can be previewed inside a review"}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Input
          label="What is it called?"
          value={label}
          onChange={(value) => {
            setTouchedLabel(true)
            setLabel(value)
          }}
          placeholder="Customer Validation Report"
        />
      </div>

      {error && (
        <p role="alert" className="text-caption text-destructive">
          Not saved. {error}
        </p>
      )}

      <Button
        type="submit"
        size="xs"
        isDisabled={!valid || !label.trim()}
        isLoading={busy}
        showTextWhileLoading
        // The spinner takes the icon's place while it saves.
        iconLeading={busy ? undefined : Plus}
      >
        Add link
      </Button>
    </form>
  )
}
