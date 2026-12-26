"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog"
import { WithTooltip } from "@/components/ui/with-tooltip"
import { usePwaInstall } from "@/lib/hooks/use-pwa-install"
import {
  IconBrandAndroid,
  IconBrandApple,
  IconDeviceDesktop,
  IconDownload
} from "@tabler/icons-react"
import { useState } from "react"

interface InstallInstructionsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isIOS: boolean
}

export function InstallInstructionsDialog({
  open,
  onOpenChange,
  isIOS
}: InstallInstructionsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconDownload size={18} />
            Install Chatbot UI
          </DialogTitle>
          <DialogDescription>
            Add this app to your home screen or desktop for full-screen,
            app-like access.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm">
          {isIOS && (
            <div className="border-primary/40 bg-primary/5 rounded-lg border p-3 text-xs">
              Tip: On iPhone/iPad, use <strong>Safari</strong> to add this app
              to your Home Screen.
            </div>
          )}

          <div className="bg-muted/40 space-y-1.5 rounded-lg border p-3">
            <div className="flex items-center gap-2 font-semibold">
              <IconBrandAndroid size={16} />
              <span>Android (Chrome)</span>
            </div>
            <p className="text-muted-foreground text-xs leading-relaxed">
              Tap the <strong>⋮</strong> menu in Chrome, select{" "}
              <strong>Install app</strong> (or{" "}
              <strong>Add to Home screen</strong>), then tap{" "}
              <strong>Install</strong>.
            </p>
          </div>

          <div className="bg-muted/40 space-y-1.5 rounded-lg border p-3">
            <div className="flex items-center gap-2 font-semibold">
              <IconBrandApple size={16} />
              <span>iPhone / iPad (Safari)</span>
            </div>
            <p className="text-muted-foreground text-xs leading-relaxed">
              Tap the <strong>Share</strong> button, scroll down, choose{" "}
              <strong>Add to Home Screen</strong>, and tap <strong>Add</strong>.
            </p>
          </div>

          <div className="bg-muted/40 space-y-1.5 rounded-lg border p-3">
            <div className="flex items-center gap-2 font-semibold">
              <IconDeviceDesktop size={16} />
              <span>Desktop (Chrome / Edge)</span>
            </div>
            <p className="text-muted-foreground text-xs leading-relaxed">
              Click the <strong>Install</strong> icon in the browser address bar
              and confirm installation.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Got it
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface InstallAppButtonProps {
  iconSize?: number
}

export function InstallAppButton({ iconSize = 28 }: InstallAppButtonProps) {
  const { canPrompt, isInstalled, isIOS, promptInstall } = usePwaInstall()
  const [showInstructions, setShowInstructions] = useState(false)

  if (isInstalled) {
    return null
  }

  const handleClick = async () => {
    if (canPrompt) {
      const outcome = await promptInstall()
      if (outcome !== "unavailable") return
    }
    setShowInstructions(true)
  }

  return (
    <>
      <WithTooltip
        display={<div>Install App</div>}
        trigger={
          <button
            type="button"
            aria-label="Install App"
            onClick={handleClick}
            className="hover:opacity-50"
          >
            <IconDownload size={iconSize} />
          </button>
        }
      />

      <InstallInstructionsDialog
        open={showInstructions}
        onOpenChange={setShowInstructions}
        isIOS={isIOS}
      />
    </>
  )
}
