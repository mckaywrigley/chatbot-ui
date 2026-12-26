"use client"

import { cn } from "@/lib/utils"
import React, { useCallback, useEffect, useRef, useState } from "react"

interface ResizableSplitProps {
  left: React.ReactNode
  right: React.ReactNode
  defaultLeftPercent?: number
  minLeftPercent?: number
  maxLeftPercent?: number
  className?: string
}

export function ResizableSplit({
  left,
  right,
  defaultLeftPercent = 36,
  minLeftPercent = 24,
  maxLeftPercent = 60,
  className
}: ResizableSplitProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [leftPercent, setLeftPercent] = useState(defaultLeftPercent)
  const [isDragging, setIsDragging] = useState(false)

  const clamp = useCallback(
    (val: number) => Math.min(maxLeftPercent, Math.max(minLeftPercent, val)),
    [minLeftPercent, maxLeftPercent]
  )

  useEffect(() => {
    if (!isDragging) return

    const onPointerMove = (e: PointerEvent) => {
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      if (rect.width === 0) return
      const next = ((e.clientX - rect.left) / rect.width) * 100
      setLeftPercent(clamp(next))
    }

    const onPointerUp = () => {
      setIsDragging(false)
    }

    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerUp)
    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
    }
  }, [isDragging, clamp])

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex size-full min-h-0 flex-col lg:flex-row",
        isDragging && "select-none",
        className
      )}
    >
      <div
        className="flex min-h-0 w-full flex-col lg:h-full lg:shrink-0"
        style={{ flexBasis: `${leftPercent}%` }}
      >
        {left}
      </div>

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize panels"
        tabIndex={0}
        onPointerDown={e => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onKeyDown={e => {
          if (e.key === "ArrowLeft") setLeftPercent(p => clamp(p - 2))
          if (e.key === "ArrowRight") setLeftPercent(p => clamp(p + 2))
        }}
        className={cn(
          "bg-border hover:bg-primary/60 hidden w-[4px] shrink-0 cursor-col-resize transition-colors focus-visible:outline-none lg:block",
          isDragging && "bg-primary"
        )}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:h-full">
        {right}
      </div>
    </div>
  )
}
