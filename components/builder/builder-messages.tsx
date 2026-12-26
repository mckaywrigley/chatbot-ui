"use client"

import { Button } from "@/components/ui/button"
import {
  BuilderMessageWithFragment,
  extractFilesMap
} from "@/lib/builder/types"
import { cn } from "@/lib/utils"
import { Tables } from "@/supabase/types"
import {
  IconAlertTriangle,
  IconChevronRight,
  IconCode,
  IconLoader2,
  IconRefresh,
  IconSparkles
} from "@tabler/icons-react"
import { formatDistanceToNow } from "date-fns"
import { useEffect, useRef } from "react"

interface BuilderMessagesProps {
  messages: BuilderMessageWithFragment[]
  activeFragment: Tables<"builder_fragments"> | null
  onSelectFragment: (fragment: Tables<"builder_fragments">) => void
  isGenerating: boolean
  onRetryLastPrompt?: () => void
}

export function BuilderMessages({
  messages,
  activeFragment,
  onSelectFragment,
  isGenerating,
  onRetryLastPrompt
}: BuilderMessagesProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages.length, isGenerating])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-4">
      {messages.length === 0 && !isGenerating && (
        <div className="text-muted-foreground flex flex-1 flex-col items-center justify-center px-4 text-center text-sm">
          <IconSparkles className="mb-2 opacity-60" size={28} />
          <p>
            Describe the website you want to build to generate your first
            version.
          </p>
        </div>
      )}

      {messages.map(msg => {
        if (msg.role === "user") {
          return (
            <div key={msg.id} className="flex justify-end pl-8">
              <div className="bg-primary text-primary-foreground max-w-[90%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-sm shadow-sm">
                {msg.content}
              </div>
            </div>
          )
        }

        const isError = msg.type === "error"
        const fragment = msg.fragment
        const isActive = Boolean(fragment && activeFragment?.id === fragment.id)
        const fileCount = fragment
          ? Object.keys(extractFilesMap(fragment.files)).length
          : 0

        return (
          <div key={msg.id} className="flex flex-col gap-2 pr-4">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full border",
                  isError
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-border bg-muted text-foreground"
                )}
              >
                {isError ? (
                  <IconAlertTriangle size={13} />
                ) : (
                  <IconSparkles size={13} />
                )}
              </span>
              <span>{isError ? "Generation failed" : "Website Builder"}</span>
              <span className="text-muted-foreground font-normal">
                {formatDistanceToNow(new Date(msg.created_at), {
                  addSuffix: true
                })}
              </span>
            </div>

            <div
              className={cn(
                "ml-8 space-y-2.5 rounded-xl border px-3.5 py-3 text-sm",
                isError
                  ? "border-destructive/40 bg-destructive/5 text-destructive"
                  : "bg-card text-card-foreground"
              )}
            >
              <p className="whitespace-pre-wrap break-words leading-relaxed">
                {msg.content}
              </p>

              {isError && onRetryLastPrompt && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 gap-1.5 text-xs"
                  onClick={onRetryLastPrompt}
                  disabled={isGenerating}
                >
                  <IconRefresh size={13} />
                  Retry
                </Button>
              )}

              {fragment && (
                <button
                  type="button"
                  onClick={() => onSelectFragment(fragment)}
                  className={cn(
                    "hover:border-primary/60 flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors",
                    isActive
                      ? "border-primary bg-primary/10"
                      : "bg-muted/40 border-border"
                  )}
                >
                  <IconCode
                    size={16}
                    className={cn(
                      "shrink-0",
                      isActive ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold">
                      {fragment.title}
                    </div>
                    <div className="text-muted-foreground text-[11px]">
                      {fileCount} {fileCount === 1 ? "file" : "files"} · Click
                      to preview
                    </div>
                  </div>
                  <IconChevronRight
                    size={15}
                    className="text-muted-foreground shrink-0"
                  />
                </button>
              )}
            </div>
          </div>
        )
      })}

      {isGenerating && (
        <div className="flex flex-col gap-2 pr-4">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="border-border bg-muted flex size-6 items-center justify-center rounded-full border">
              <IconLoader2 size={13} className="animate-spin" />
            </span>
            <span>Website Builder</span>
          </div>
          <div className="bg-muted/40 text-muted-foreground ml-8 flex items-center gap-2.5 rounded-xl border border-dashed px-3.5 py-3 text-sm">
            <IconLoader2 size={15} className="shrink-0 animate-spin" />
            <span>Designing layout and generating website files...</span>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  )
}
