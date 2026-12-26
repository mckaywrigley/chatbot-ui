import { BuilderFilesMap, BuilderGenerationResult, TreeItem } from "./types"

const SLUG_ADJECTIVES = [
  "amber",
  "bright",
  "cobalt",
  "crisp",
  "lumen",
  "modern",
  "nova",
  "pixel",
  "prism",
  "rapid",
  "sleek",
  "solar",
  "swift",
  "vivid"
]

const SLUG_NOUNS = [
  "app",
  "atlas",
  "canvas",
  "deck",
  "folio",
  "forge",
  "grid",
  "hub",
  "launch",
  "page",
  "portal",
  "site",
  "studio",
  "web"
]

export function generateProjectSlug(prompt?: string): string {
  if (prompt) {
    const cleaned = prompt
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .trim()
      .split(/\s+/)
      .filter(word => word.length > 2)
      .slice(0, 4)

    if (cleaned.length >= 2) {
      return cleaned.join("-").slice(0, 60)
    }
  }

  const adj =
    SLUG_ADJECTIVES[Math.floor(Math.random() * SLUG_ADJECTIVES.length)]
  const noun = SLUG_NOUNS[Math.floor(Math.random() * SLUG_NOUNS.length)]
  return `${adj}-${noun}`
}

export function sanitizeFilePath(rawPath: string): string | null {
  const normalized = rawPath
    .replace(/\\/g, "/")
    .replace(/^\.?\//, "")
    .replace(/\/+/g, "/")
    .trim()

  if (!normalized || normalized.endsWith("/")) {
    return null
  }

  const segments = normalized.split("/")
  if (segments.some(seg => !seg || seg === "." || seg === "..")) {
    return null
  }

  return segments.join("/")
}

export function getLanguageFromExtension(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() || ""
  const map: Record<string, string> = {
    html: "html",
    htm: "html",
    css: "css",
    scss: "scss",
    js: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    jsx: "jsx",
    ts: "typescript",
    tsx: "tsx",
    json: "json",
    svg: "xml",
    xml: "xml",
    md: "markdown",
    yml: "yaml",
    yaml: "yaml"
  }
  return map[ext] || "text"
}

export function convertFilesToTreeItems(files: BuilderFilesMap): TreeItem[] {
  interface TreeNode {
    [key: string]: TreeNode | null
  }

  const tree: TreeNode = {}
  const sortedPaths = Object.keys(files).sort((a, b) => a.localeCompare(b))

  for (const filePath of sortedPaths) {
    const cleanPath = sanitizeFilePath(filePath)
    if (!cleanPath) continue

    const parts = cleanPath.split("/")
    let current = tree

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i]
      if (!current[part] || current[part] === null) {
        current[part] = {}
      }
      current = current[part] as TreeNode
    }

    const fileName = parts[parts.length - 1]
    current[fileName] = null
  }

  function convertNode(node: TreeNode): TreeItem[] {
    const entries = Object.entries(node).sort(([aKey, aVal], [bKey, bVal]) => {
      const aIsDir = aVal !== null
      const bIsDir = bVal !== null
      if (aIsDir !== bIsDir) return aIsDir ? -1 : 1
      return aKey.localeCompare(bKey)
    })

    const children: TreeItem[] = []
    for (const [key, value] of entries) {
      if (value === null) {
        children.push(key)
      } else {
        children.push([key, ...convertNode(value)])
      }
    }
    return children
  }

  return convertNode(tree)
}

function normalizeFilesMap(raw: Record<string, unknown>): BuilderFilesMap {
  const files: BuilderFilesMap = {}
  for (const [path, content] of Object.entries(raw)) {
    const clean = sanitizeFilePath(path)
    if (clean && typeof content === "string") {
      files[clean] = content
    }
  }
  return files
}

function tryParseJsonCandidate(
  candidate: string
): BuilderGenerationResult | null {
  try {
    const parsed = JSON.parse(candidate)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null
    }

    const filesObj = parsed.files
    if (!filesObj || typeof filesObj !== "object" || Array.isArray(filesObj)) {
      return null
    }

    const files = normalizeFilesMap(filesObj as Record<string, unknown>)
    if (Object.keys(files).length === 0) {
      return null
    }

    return {
      title:
        typeof parsed.title === "string" && parsed.title.trim()
          ? parsed.title.trim().slice(0, 120)
          : "Generated Website",
      summary:
        typeof parsed.summary === "string" && parsed.summary.trim()
          ? parsed.summary.trim()
          : "Generated website files and live preview.",
      files
    }
  } catch {
    return null
  }
}

export function parseGeneratedWebsiteOutput(
  rawText: string
): BuilderGenerationResult | null {
  const trimmed = rawText.trim()
  if (!trimmed) return null

  // 1. Direct JSON parse
  const direct = tryParseJsonCandidate(trimmed)
  if (direct) return direct

  // 2. JSON inside fenced code block
  const jsonFenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (jsonFenceMatch?.[1]) {
    const fromFence = tryParseJsonCandidate(jsonFenceMatch[1].trim())
    if (fromFence) return fromFence
  }

  // 3. First outer JSON object slice
  const firstBrace = trimmed.indexOf("{")
  const lastBrace = trimmed.lastIndexOf("}")
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const sliced = trimmed.slice(firstBrace, lastBrace + 1)
    const fromSlice = tryParseJsonCandidate(sliced)
    if (fromSlice) return fromSlice
  }

  // 4. Fallback: extract fenced HTML / CSS / JS blocks
  const files: BuilderFilesMap = {}
  const htmlMatch = trimmed.match(/```html\s*([\s\S]*?)```/i)
  const cssMatch = trimmed.match(/```css\s*([\s\S]*?)```/i)
  const jsMatch = trimmed.match(/```(?:js|javascript)\s*([\s\S]*?)```/i)

  if (htmlMatch?.[1]) {
    files["index.html"] = htmlMatch[1].trim()
  }
  if (cssMatch?.[1]) {
    files["styles.css"] = cssMatch[1].trim()
  }
  if (jsMatch?.[1]) {
    files["app.js"] = jsMatch[1].trim()
  }

  if (Object.keys(files).length > 0) {
    return {
      title: "Generated Website",
      summary: "Website generated from model response.",
      files
    }
  }

  // 5. Fallback: raw HTML document
  if (/<!doctype html>|<html[\s>]/i.test(trimmed)) {
    return {
      title: "Generated Website",
      summary: "Single-file HTML website generated.",
      files: {
        "index.html": trimmed
      }
    }
  }

  return null
}
