import { ToolkitBrowser } from "@/components/toolkit/toolkit-browser"
import { parseToolkitMarkdown } from "@/lib/toolkit/parse-toolkit"
import fs from "fs/promises"
import path from "path"

export default async function ToolkitPage() {
  const filePath = path.join(process.cwd(), "docs", "ai-engineering-toolkit.md")
  const markdown = await fs.readFile(filePath, "utf-8")
  const categories = parseToolkitMarkdown(markdown)

  return <ToolkitBrowser categories={categories} />
}
