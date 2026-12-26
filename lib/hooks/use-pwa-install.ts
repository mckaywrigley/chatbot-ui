"use client"

import { useCallback, useEffect, useState } from "react"

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed"
    platform: string
  }>
  prompt: () => Promise<void>
}

export function isIOSUserAgent(userAgent: string): boolean {
  return /iphone|ipad|ipod/i.test(userAgent)
}

export function checkIsStandalone(): boolean {
  if (typeof window === "undefined") return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    nav.standalone === true
  )
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)

  useEffect(() => {
    setIsInstalled(checkIsStandalone())
    setIsIOS(isIOSUserAgent(window.navigator.userAgent))

    const mediaQuery = window.matchMedia?.("(display-mode: standalone)")
    const handleDisplayChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsInstalled(true)
        setDeferredPrompt(null)
      }
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.addEventListener("appinstalled", handleAppInstalled)
    mediaQuery?.addEventListener?.("change", handleDisplayChange)

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      )
      window.removeEventListener("appinstalled", handleAppInstalled)
      mediaQuery?.removeEventListener?.("change", handleDisplayChange)
    }
  }, [])

  const promptInstall = useCallback(async (): Promise<
    "accepted" | "dismissed" | "unavailable"
  > => {
    if (!deferredPrompt) return "unavailable"

    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    setDeferredPrompt(null)
    if (choice.outcome === "accepted") {
      setIsInstalled(true)
    }
    return choice.outcome
  }, [deferredPrompt])

  return {
    canPrompt: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    promptInstall
  }
}
