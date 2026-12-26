export interface ToolkitTool {
  id: string
  name: string
  url: string
  description: string
  group: string
  category: string
  language?: string
  license?: string
  pricing?: string
  features?: string[]
}

export interface ToolkitCategory {
  id: string
  group: string
  title: string
  tools: ToolkitTool[]
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function stripLeadingEmoji(heading: string): string {
  return heading
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, "")
    .trim()
}

function parseLinkCell(cell: string): { name: string; url: string } {
  const match = cell.trim().match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/)
  if (match) {
    return { name: match[1].trim(), url: match[2].trim() }
  }
  return { name: cell.trim(), url: "" }
}

function splitMarkdownRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "")
  return trimmed.split("|").map(part => part.trim())
}

function isSeparatorRow(cells: string[]): boolean {
  return cells.length > 0 && cells.every(c => /^:?-{2,}:?$/.test(c))
}

function isSafeValue(val?: string): string | undefined {
  if (!val) return undefined
  const trimmed = val.trim()
  if (!trimmed || trimmed === "-") return undefined
  return trimmed
}

export function parseToolkitMarkdown(markdown: string): ToolkitCategory[] {
  const lines = markdown.split(/\r?\n/)
  const categories: ToolkitCategory[] = []

  let currentGroup = ""
  let currentCategoryId: string | null = null
  let headers: string[] | null = null
  let stopParsing = false

  const getCurrentCategory = (): ToolkitCategory | null =>
    currentCategoryId
      ? categories.find(c => c.id === currentCategoryId) || null
      : null

  const ensureCategory = (title: string): ToolkitCategory => {
    const cleanTitle = stripLeadingEmoji(title)
    const id = slugify(`${currentGroup}-${cleanTitle}`) || slugify(cleanTitle)
    const existing = categories.find(c => c.id === id)
    if (existing) {
      currentCategoryId = existing.id
      return existing
    }
    const created: ToolkitCategory = {
      id,
      group: currentGroup || cleanTitle,
      title: cleanTitle,
      tools: []
    }
    categories.push(created)
    currentCategoryId = created.id
    return created
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()

    if (line.startsWith("## ")) {
      const heading = stripLeadingEmoji(line.slice(3))
      if (/^contributing$/i.test(heading)) {
        stopParsing = true
        break
      }
      if (/^table of contents$/i.test(heading)) {
        currentGroup = ""
        currentCategoryId = null
        headers = null
        continue
      }
      currentGroup = heading
      currentCategoryId = null
      headers = null
      continue
    }

    if (stopParsing) break

    if (line.startsWith("### ")) {
      const heading = line.slice(4).trim()
      if (currentGroup) {
        ensureCategory(heading)
      }
      headers = null
      continue
    }

    if (!line.startsWith("|")) {
      continue
    }

    const cells = splitMarkdownRow(line)
    if (isSeparatorRow(cells)) {
      continue
    }

    if (!headers) {
      headers = cells.map(h => h.toLowerCase())
      if (!currentCategoryId && currentGroup) {
        ensureCategory(currentGroup)
      }
      continue
    }

    const activeCategory = getCurrentCategory()
    if (!activeCategory) {
      continue
    }

    const row: Record<string, string> = {}
    headers.forEach((header, idx) => {
      row[header] = cells[idx] || ""
    })

    const primaryCell =
      row["tool"] || row["framework"] || row["platform"] || cells[0] || ""
    const { name, url } = parseLinkCell(primaryCell)
    if (!name) continue

    const rawFeatures = isSafeValue(row["features"])
    const features = rawFeatures
      ? rawFeatures
          .split(",")
          .map(f => f.trim())
          .filter(Boolean)
      : undefined

    const toolId = `${activeCategory.id}-${slugify(name)}`
    activeCategory.tools.push({
      id: toolId,
      name,
      url,
      description: row["description"] || "",
      group: activeCategory.group,
      category: activeCategory.title,
      language: isSafeValue(row["language"]),
      license: isSafeValue(row["license"]),
      pricing: isSafeValue(row["pricing"]),
      features
    })
  }

  return categories.filter(category => category.tools.length > 0)
}
