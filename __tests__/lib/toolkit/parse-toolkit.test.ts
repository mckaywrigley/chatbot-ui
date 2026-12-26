/**
 * @jest-environment node
 */
import { parseToolkitMarkdown } from "@/lib/toolkit/parse-toolkit"
import fs from "fs"
import path from "path"

describe("parseToolkitMarkdown", () => {
  test("parses standard tool tables and inference platform tables", () => {
    const sample = `
## 🛠️ Tooling for AI Engineers

### Vector Databases

| Tool | Description | Language | License |
|------|-------------|----------|---------|
| [Pinecone](https://www.pinecone.io/) | Managed vector DB | API/SDK | Commercial |
| [Qdrant](https://github.com/qdrant/qdrant) | Similarity search | Rust | Apache-2.0 |

## 🤖 Agent Frameworks

| Framework | Description | Language | License |
|-----------|-------------|----------|---------|
| [LangGraph](https://github.com/langchain-ai/langgraph) | Graph agents | Python | MIT |

## 📦 LLM Development & Optimization

### LLM Inference Platforms

| Platform | Description | Pricing | Features |
|----------|-------------|---------|----------|
| [Groq](https://groq.com/) | Fast LPU engine | Free tier + Pay-per-use | Low latency, High throughput |

## 🤝 Contributing

| Ignored | Description | Language | License |
|---------|-------------|----------|---------|
| [Skip](https://example.com) | Should not be parsed | JS | MIT |
`

    const categories = parseToolkitMarkdown(sample)
    expect(categories).toHaveLength(3)
    expect(categories[0].title).toBe("Vector Databases")
    expect(categories[0].tools).toHaveLength(2)
    expect(categories[0].tools[0]).toMatchObject({
      name: "Pinecone",
      url: "https://www.pinecone.io/",
      language: "API/SDK",
      license: "Commercial"
    })
    expect(categories[1].title).toBe("Agent Frameworks")
    expect(categories[1].tools[0].name).toBe("LangGraph")
    expect(categories[2].title).toBe("LLM Inference Platforms")
    expect(categories[2].tools[0].pricing).toBe("Free tier + Pay-per-use")
    expect(categories[2].tools[0].features).toEqual([
      "Low latency",
      "High throughput"
    ])
  })

  test("parses docs/ai-engineering-toolkit.md cleanly with 100+ tools", () => {
    const docPath = path.join(process.cwd(), "docs", "ai-engineering-toolkit.md")
    const markdown = fs.readFileSync(docPath, "utf-8")
    const categories = parseToolkitMarkdown(markdown)

    const totalTools = categories.reduce((sum, c) => sum + c.tools.length, 0)
    expect(categories.length).toBeGreaterThanOrEqual(12)
    expect(totalTools).toBeGreaterThanOrEqual(100)
    expect(categories.some(c => c.title === "Vector Databases")).toBe(true)
    expect(categories.some(c => c.title === "Agent Frameworks")).toBe(true)
    expect(categories.some(c => c.title === "LLM Inference Platforms")).toBe(
      true
    )
    expect(categories.some(c => c.title === "Contributing")).toBe(false)
  })
})
