import { sanitizeFilePath } from "./file-tree"
import { BuilderFilesMap } from "./types"

function lookupFile(files: BuilderFilesMap, href: string): string | null {
  const cleaned = sanitizeFilePath(href.split("?")[0].split("#")[0])
  if (!cleaned) return null

  if (files[cleaned] !== undefined) return cleaned

  const matchKey = Object.keys(files).find(
    key => sanitizeFilePath(key)?.toLowerCase() === cleaned.toLowerCase()
  )
  return matchKey || null
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/**
 * Inlines linked local CSS and JS files into the entry HTML document
 * so multi-file websites execute cleanly inside a sandboxed srcDoc iframe.
 */
export function buildPreviewSrcDoc(files: BuilderFilesMap): string {
  const keys = Object.keys(files)
  if (keys.length === 0) {
    return ""
  }

  const htmlKey =
    keys.find(k => sanitizeFilePath(k)?.toLowerCase() === "index.html") ||
    keys.find(k => k.toLowerCase().endsWith(".html")) ||
    keys.find(k => k.toLowerCase().endsWith(".htm"))

  if (!htmlKey) {
    const css = keys
      .filter(k => k.toLowerCase().endsWith(".css"))
      .map(k => files[k])
      .join("\n")

    const fileList = keys
      .map(k => `<li><code>${k.replace(/</g, "&lt;")}</code></li>`)
      .join("")

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body { font-family: system-ui, sans-serif; padding: 2rem; color: #1f2937; background: #f9fafb; }
    .card { max-width: 600px; margin: 2rem auto; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 1.5rem; }
    code { background: #f3f4f6; padding: 0.15rem 0.35rem; border-radius: 4px; font-size: 0.9em; }
    ${css}
  </style>
</head>
<body>
  <div class="card">
    <h2>No <code>index.html</code> entry file found</h2>
    <p>Switch to the <strong>Code</strong> tab to inspect the generated files:</p>
    <ul>${fileList}</ul>
  </div>
</body>
</html>`
  }

  let html = files[htmlKey]
  const inlinedCssKeys = new Set<string>()
  const inlinedJsKeys = new Set<string>()

  // Replace local stylesheet links with inline <style> tags
  html = html.replace(
    /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*\/?>|<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']stylesheet["'][^>]*\/?>/gi,
    (fullMatch, href1, href2) => {
      const href = (href1 || href2 || "").trim()
      if (!href || /^(https?:|\/\/|data:)/i.test(href)) return fullMatch

      const targetKey = lookupFile(files, href)
      if (!targetKey) return fullMatch

      inlinedCssKeys.add(targetKey)
      return `<style data-file="${escapeRegExp(targetKey)}">\n${files[targetKey]}\n</style>`
    }
  )

  // Replace local <script src="..."> tags with inline <script> tags
  html = html.replace(
    /<script\b([^>]*)src=["']([^"']+)["']([^>]*)><\/script>/gi,
    (fullMatch, before, src, after) => {
      const trimmedSrc = src.trim()
      if (!trimmedSrc || /^(https?:|\/\/|data:)/i.test(trimmedSrc)) {
        return fullMatch
      }

      const targetKey = lookupFile(files, trimmedSrc)
      if (!targetKey) return fullMatch

      inlinedJsKeys.add(targetKey)
      const isModule = /type=["']module["']/i.test(`${before} ${after}`)
      const typeAttr = isModule ? ' type="module"' : ""
      const safeJs = files[targetKey].replace(/<\/script>/gi, "<\\/script>")
      return `<script${typeAttr} data-file="${targetKey}">\n${safeJs}\n</script>`
    }
  )

  // Inject unreferenced top-level CSS/JS if present (single-file safety net)
  const extraStyles = keys
    .filter(k => k.toLowerCase().endsWith(".css") && !inlinedCssKeys.has(k))
    .map(k => `<style data-file="${k}">\n${files[k]}\n</style>`)
    .join("\n")

  const extraScripts = keys
    .filter(
      k => /\.(js|mjs)$/i.test(k) && !inlinedJsKeys.has(k) && !html.includes(k)
    )
    .map(k => {
      const safeJs = files[k].replace(/<\/script>/gi, "<\\/script>")
      return `<script data-file="${k}">\n${safeJs}\n</script>`
    })
    .join("\n")

  if (extraStyles) {
    html = /<\/head>/i.test(html)
      ? html.replace(/<\/head>/i, `${extraStyles}\n</head>`)
      : `${extraStyles}\n${html}`
  }

  if (extraScripts) {
    html = /<\/body>/i.test(html)
      ? html.replace(/<\/body>/i, `${extraScripts}\n</body>`)
      : `${html}\n${extraScripts}`
  }

  return html
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[i] = c >>> 0
  }
  return table
})()

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

/**
 * Pure TypeScript ZIP builder (STORE method, zero dependencies)
 * for exporting generated website files as a downloadable .zip archive.
 */
export function createZipBytes(files: BuilderFilesMap): Uint8Array {
  const encoder = new TextEncoder()
  const localParts: Uint8Array[] = []
  const centralParts: Uint8Array[] = []
  let offset = 0
  let fileCount = 0

  for (const [rawPath, content] of Object.entries(files)) {
    const cleanPath = sanitizeFilePath(rawPath)
    if (!cleanPath) continue

    const nameBytes = encoder.encode(cleanPath)
    const dataBytes = encoder.encode(content)
    const checksum = crc32(dataBytes)

    // Local file header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length)
    const lv = new DataView(localHeader.buffer)
    lv.setUint32(0, 0x04034b50, true) // Signature
    lv.setUint16(4, 20, true) // Version needed
    lv.setUint16(6, 0x0800, true) // UTF-8 flag
    lv.setUint16(8, 0, true) // STORE (uncompressed)
    lv.setUint16(10, 0, true) // Mod time
    lv.setUint16(12, 0x5421, true) // Mod date
    lv.setUint32(14, checksum, true)
    lv.setUint32(18, dataBytes.length, true)
    lv.setUint32(22, dataBytes.length, true)
    lv.setUint16(26, nameBytes.length, true)
    lv.setUint16(28, 0, true)
    localHeader.set(nameBytes, 30)

    localParts.push(localHeader, dataBytes)

    // Central directory entry (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.length)
    const cv = new DataView(centralHeader.buffer)
    cv.setUint32(0, 0x02014b50, true) // Signature
    cv.setUint16(4, 20, true) // Version made by
    cv.setUint16(6, 20, true) // Version needed
    cv.setUint16(8, 0x0800, true) // UTF-8 flag
    cv.setUint16(10, 0, true) // STORE
    cv.setUint16(12, 0, true)
    cv.setUint16(14, 0x5421, true)
    cv.setUint32(16, checksum, true)
    cv.setUint32(20, dataBytes.length, true)
    cv.setUint32(24, dataBytes.length, true)
    cv.setUint16(28, nameBytes.length, true)
    cv.setUint16(30, 0, true)
    cv.setUint16(32, 0, true)
    cv.setUint16(34, 0, true)
    cv.setUint16(36, 0, true)
    cv.setUint32(38, 0, true)
    cv.setUint32(42, offset, true)
    centralHeader.set(nameBytes, 46)

    centralParts.push(centralHeader)
    offset += localHeader.length + dataBytes.length
    fileCount++
  }

  const centralSize = centralParts.reduce((acc, part) => acc + part.length, 0)
  const endRecord = new Uint8Array(22)
  const ev = new DataView(endRecord.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(4, 0, true)
  ev.setUint16(6, 0, true)
  ev.setUint16(8, fileCount, true)
  ev.setUint16(10, fileCount, true)
  ev.setUint32(12, centralSize, true)
  ev.setUint32(16, offset, true)
  ev.setUint16(20, 0, true)

  const totalSize = offset + centralSize + endRecord.length
  const output = new Uint8Array(totalSize)
  let cursor = 0
  for (const part of [...localParts, ...centralParts, endRecord]) {
    output.set(part, cursor)
    cursor += part.length
  }

  return output
}

export function createZipBlob(files: BuilderFilesMap): Blob {
  return new Blob([createZipBytes(files)], { type: "application/zip" })
}
