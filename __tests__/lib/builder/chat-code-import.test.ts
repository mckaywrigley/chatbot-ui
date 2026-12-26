/**
 * @jest-environment node
 */
import {
  codeBlockToBuilderFiles,
  isBuilderImportableLanguage,
  isPreviewableWebLanguage
} from "@/lib/builder/chat-code-import"

describe("chat-code-import helpers", () => {
  test("detects previewable and importable web languages", () => {
    expect(isPreviewableWebLanguage("html")).toBe(true)
    expect(isPreviewableWebLanguage("SVG")).toBe(true)
    expect(isPreviewableWebLanguage("css")).toBe(true)
    expect(isPreviewableWebLanguage("javascript")).toBe(true)
    expect(isPreviewableWebLanguage("tsx")).toBe(false)
    expect(isPreviewableWebLanguage("python")).toBe(false)

    expect(isBuilderImportableLanguage("tsx")).toBe(true)
    expect(isBuilderImportableLanguage("jsx")).toBe(true)
    expect(isBuilderImportableLanguage("html")).toBe(true)
    expect(isBuilderImportableLanguage("rust")).toBe(false)
  })

  test("preserves full HTML document verbatim", () => {
    const html = "<!DOCTYPE html><html><body><h1>Full</h1></body></html>"
    const result = codeBlockToBuilderFiles("html", html)
    expect(result.files["index.html"]).toBe(html)
  })

  test("wraps HTML snippets with HTML5 + Tailwind boilerplate", () => {
    const result = codeBlockToBuilderFiles("html", "<section>Hello</section>")
    expect(result.files["index.html"]).toContain("<!DOCTYPE html>")
    expect(result.files["index.html"]).toContain("<section>Hello</section>")
  })

  test("wraps SVG, CSS, JS, and TSX code blocks appropriately", () => {
    const svg = codeBlockToBuilderFiles("svg", '<svg viewBox="0 0 10 10"></svg>')
    expect(svg.files["graphic.svg"]).toContain("<svg")
    expect(svg.files["index.html"]).toContain("<svg")

    const css = codeBlockToBuilderFiles("css", ".btn { color: teal; }")
    expect(css.files["styles.css"]).toBe(".btn { color: teal; }")
    expect(css.files["index.html"]).toContain('./styles.css')

    const js = codeBlockToBuilderFiles("javascript", "console.log('hi')")
    expect(js.files["app.js"]).toBe("console.log('hi')")
    expect(js.files["index.html"]).toContain('./app.js')

    const tsx = codeBlockToBuilderFiles("tsx", "export default function App() {}")
    expect(tsx.files["src/Component.tsx"]).toContain("function App")
    expect(tsx.files["index.html"]).toContain("src/Component.tsx")
  })
})
