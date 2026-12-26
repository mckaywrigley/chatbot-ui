/**
 * @jest-environment node
 */
import { isIOSUserAgent } from "@/lib/hooks/use-pwa-install"

describe("PWA install helpers", () => {
  test("detects iOS user agents accurately", () => {
    expect(
      isIOSUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15"
      )
    ).toBe(true)
    expect(
      isIOSUserAgent(
        "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15"
      )
    ).toBe(true)
    expect(
      isIOSUserAgent(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36"
      )
    ).toBe(false)
    expect(
      isIOSUserAgent(
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0"
      )
    ).toBe(false)
  })
})
