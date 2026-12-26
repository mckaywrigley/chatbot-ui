"use client"

import { Button } from "@/components/ui/button"
import { WithTooltip } from "@/components/ui/with-tooltip"
import { buildPreviewSrcDoc, createZipBlob } from "@/lib/builder/preview"
import { BuilderFilesMap } from "@/lib/builder/types"
import { cn } from "@/lib/utils"
import {
  IconDeviceDesktop,
  IconDeviceMobile,
  IconDeviceTablet,
  IconDownload,
  IconExternalLink,
  IconRefresh,
  IconWorld
} from "@tabler/icons-react"
import { useMemo, useState } from "react"

type ViewportMode = "desktop" | "tablet" | "mobile"

interface BuilderPreviewProps {
  projectName: string
  files: BuilderFilesMap
  sandboxUrl?: string | null
}

const VIEWPORT_WIDTH: Record<ViewportMode, string> = {
  desktop: "100%",
  tablet: "768px",
  mobile: "390px"
}

export function BuilderPreview({
  projectName,
  files,
  sandboxUrl
}: BuilderPreviewProps) {
  const [refreshKey, setRefreshKey] = useState(0)
  const [viewport, setViewport] = useState<ViewportMode>("desktop")
  const [useSandbox, setUseSandbox] = useState(Boolean(sandboxUrl))

  const srcDoc = useMemo(() => buildPreviewSrcDoc(files), [files])

  const handleOpenNewTab = () => {
    if (useSandbox && sandboxUrl) {
      window.open(sandboxUrl, "_blank", "noopener,noreferrer")
      return
    }
    if (!srcDoc) return
    const blob = new Blob([srcDoc], { type: "text/html" })
    const url = URL.createObjectURL(blob)
    window.open(url, "_blank", "noopener,noreferrer")
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  const handleDownloadZip = () => {
    const blob = createZipBlob(files)
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = `${projectName || "website"}.zip`
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
  }

  const showingSandbox = Boolean(useSandbox && sandboxUrl)

  return (
    <div className="flex size-full min-h-0 flex-col">
      <div className="bg-muted/40 flex flex-wrap items-center gap-2 border-b px-3 py-2">
        <WithTooltip
          display={<div>Refresh preview</div>}
          trigger={
            <Button
              size="icon"
              variant="outline"
              className="size-8"
              onClick={() => setRefreshKey(k => k + 1)}
            >
              <IconRefresh size={15} />
            </Button>
          }
        />

        <div className="bg-background flex items-center rounded-md border p-0.5">
          {(
            [
              { id: "desktop", label: "Desktop", icon: IconDeviceDesktop },
              { id: "tablet", label: "Tablet", icon: IconDeviceTablet },
              { id: "mobile", label: "Mobile", icon: IconDeviceMobile }
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <WithTooltip
              key={id}
              display={<div>{label}</div>}
              trigger={
                <Button
                  size="icon"
                  variant={viewport === id ? "secondary" : "ghost"}
                  className="size-7"
                  onClick={() => setViewport(id)}
                >
                  <Icon size={14} />
                </Button>
              }
            />
          ))}
        </div>

        <div className="bg-background text-muted-foreground flex min-w-0 flex-1 items-center gap-2 rounded-md border px-2.5 py-1 text-xs">
          <IconWorld size={14} className="shrink-0" />
          <span className="truncate">
            {showingSandbox ? sandboxUrl : "Instant local sandbox preview"}
          </span>
        </div>

        {sandboxUrl && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            onClick={() => setUseSandbox(prev => !prev)}
          >
            {showingSandbox ? "Local Preview" : "Cloud Sandbox"}
          </Button>
        )}

        <WithTooltip
          display={<div>Open in new tab</div>}
          trigger={
            <Button
              size="icon"
              variant="outline"
              className="size-8"
              onClick={handleOpenNewTab}
              disabled={!srcDoc && !sandboxUrl}
            >
              <IconExternalLink size={15} />
            </Button>
          }
        />

        <WithTooltip
          display={<div>Download ZIP</div>}
          trigger={
            <Button
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 text-xs"
              onClick={handleDownloadZip}
              disabled={Object.keys(files).length === 0}
            >
              <IconDownload size={14} />
              <span className="hidden sm:inline">ZIP</span>
            </Button>
          }
        />
      </div>

      <div className="bg-muted/20 flex min-h-0 flex-1 items-stretch justify-center overflow-auto p-0 sm:p-2">
        <div
          className={cn(
            "size-full overflow-hidden bg-white transition-all duration-200",
            viewport !== "desktop" && "rounded-lg border shadow-md"
          )}
          style={{ maxWidth: VIEWPORT_WIDTH[viewport] }}
        >
          {showingSandbox ? (
            <iframe
              key={`sandbox-${refreshKey}`}
              title={`${projectName} cloud sandbox preview`}
              src={sandboxUrl || undefined}
              sandbox="allow-forms allow-scripts allow-same-origin"
              className="size-full border-0 bg-white"
            />
          ) : (
            <iframe
              key={`srcdoc-${refreshKey}`}
              title={`${projectName} live preview`}
              srcDoc={srcDoc}
              sandbox="allow-scripts allow-forms allow-modals"
              className="size-full border-0 bg-white"
            />
          )}
        </div>
      </div>
    </div>
  )
}
