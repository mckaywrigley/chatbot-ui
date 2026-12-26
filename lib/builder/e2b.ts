import { BuilderFilesMap } from "./types"

/**
 * Optional E2B cloud sandbox bridge.
 *
 * By default, the Website Builder uses instant in-browser srcDoc previews so
 * zero external sandbox infrastructure is required. If you deploy a sandbox
 * runner service backed by E2B (using sandbox-templates/nextjs/) and set
 * E2B_SANDBOX_SERVICE_URL (and optionally E2B_API_KEY), generated files will
 * also be forwarded to that service to obtain a live hosted sandbox URL.
 */
export async function createOptionalSandboxUrl(
  projectId: string,
  files: BuilderFilesMap
): Promise<string | null> {
  const serviceUrl = process.env.E2B_SANDBOX_SERVICE_URL
  if (!serviceUrl) {
    return null
  }

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json"
    }
    if (process.env.E2B_API_KEY) {
      headers.Authorization = `Bearer ${process.env.E2B_API_KEY}`
    }

    const res = await fetch(serviceUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        projectId,
        templateId: process.env.E2B_TEMPLATE_ID || "vibe-nextjs-template-v2",
        files
      })
    })

    if (!res.ok) {
      console.warn("Optional E2B sandbox service returned", res.status)
      return null
    }

    const data = (await res.json()) as { url?: unknown }
    if (typeof data.url === "string" && /^https?:\/\//i.test(data.url)) {
      return data.url
    }

    return null
  } catch (error) {
    console.warn("Optional E2B sandbox creation skipped:", error)
    return null
  }
}
