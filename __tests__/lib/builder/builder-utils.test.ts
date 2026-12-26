/**
 * @jest-environment node
 */
import {
  convertFilesToTreeItems,
  generateProjectSlug,
  getLanguageFromExtension,
  parseGeneratedWebsiteOutput,
  sanitizeFilePath
} from "@/lib/builder/file-tree"
import { buildPreviewSrcDoc, createZipBytes } from "@/lib/builder/preview"

describe("builder file-tree helpers", () => {
  test("sanitizeFilePath normalizes valid relative paths and rejects traversal", () => {
    expect(sanitizeFilePath("./src//app.js")).toBe("src/app.js")
    expect(sanitizeFilePath("components\\card.css")).toBe("components/card.css")
    expect(sanitizeFilePath("../secret.txt")).toBeNull()
    expect(sanitizeFilePath("src/../index.html")).toBeNull()
    expect(sanitizeFilePath("")).toBeNull()
    expect(sanitizeFilePath("folder/")).toBeNull()
  })

  test("convertFilesToTreeItems builds sorted folder-first tree", () => {
    const tree = convertFilesToTreeItems({
      "styles.css": "body {}",
      "index.html": "<html></html>",
      "js/app.js": "console.log(1)",
      "js/utils/format.js": "export const x = 1"
    })

    expect(tree).toEqual([
      ["js", ["utils", "format.js"], "app.js"],
      "index.html",
      "styles.css"
    ])
  })

  test("getLanguageFromExtension maps web extensions accurately", () => {
    expect(getLanguageFromExtension("index.html")).toBe("html")
    expect(getLanguageFromExtension("styles.css")).toBe("css")
    expect(getLanguageFromExtension("app.js")).toBe("javascript")
    expect(getLanguageFromExtension("view.tsx")).toBe("tsx")
    expect(getLanguageFromExtension("README.unknown")).toBe("text")
  })

  test("generateProjectSlug derives clean slug from prompt", () => {
    expect(generateProjectSlug("Build a Modern Real Estate Website!")).toBe(
      "build-modern-real-estate"
    )
    expect(generateProjectSlug()).toMatch(/^[a-z]+-[a-z]+$/)
  })
})

describe("parseGeneratedWebsiteOutput", () => {
  test("parses direct JSON response", () => {
    const raw = JSON.stringify({
      title: "Coffee Landing",
      summary: "Built a responsive coffee shop landing page.",
      files: {
        "index.html": "<!DOCTYPE html><html><body>Hi</body></html>",
        "styles.css": "body { color: #333; }"
      }
    })

    const parsed = parseGeneratedWebsiteOutput(raw)
    expect(parsed).not.toBeNull()
    expect(parsed?.title).toBe("Coffee Landing")
    expect(Object.keys(parsed?.files || {})).toEqual([
      "index.html",
      "styles.css"
    ])
  })

  test("parses fenced JSON inside prose", () => {
    const raw = [
      "Here is your site:",
      "```json",
      JSON.stringify({
        title: "Portfolio",
        summary: "Personal portfolio site",
        files: { "index.html": "<html><body>Portfolio</body></html>" }
      }),
      "```"
    ].join("\n")

    const parsed = parseGeneratedWebsiteOutput(raw)
    expect(parsed?.title).toBe("Portfolio")
    expect(parsed?.files["index.html"]).toContain("Portfolio")
  })

  test("falls back to fenced HTML/CSS/JS blocks", () => {
    const raw = [
      "```html",
      "<!DOCTYPE html><html><body><h1>Demo</h1></body></html>",
      "```",
      "```css",
      "h1 { color: red; }",
      "```",
      "```js",
      "console.log('ready')",
      "```"
    ].join("\n")

    const parsed = parseGeneratedWebsiteOutput(raw)
    expect(parsed?.files["index.html"]).toContain("<h1>Demo</h1>")
    expect(parsed?.files["styles.css"]).toBe("h1 { color: red; }")
    expect(parsed?.files["app.js"]).toBe("console.log('ready')")
  })

  test("strips unsafe traversal paths from JSON output", () => {
    const raw = JSON.stringify({
      title: "Safe Test",
      summary: "Testing path sanitation",
      files: {
        "index.html": "<html></html>",
        "../../etc/passwd": "nope"
      }
    })

    const parsed = parseGeneratedWebsiteOutput(raw)
    expect(Object.keys(parsed?.files || {})).toEqual(["index.html"])
  })
})

describe("preview and ZIP export", () => {
  test("buildPreviewSrcDoc inlines local CSS and JS assets", () => {
    const srcDoc = buildPreviewSrcDoc({
      "index.html":
        '<!DOCTYPE html><html><head><link rel="stylesheet" href="./styles.css"></head><body><h1>Hi</h1><script src="./app.js" defer></script></body></html>',
      "styles.css": "h1 { font-size: 2rem; }",
      "app.js": "console.log('hello')"
    })

    expect(srcDoc).toContain("h1 { font-size: 2rem; }")
    expect(srcDoc).toContain("console.log('hello')")
    expect(srcDoc).not.toContain('href="./styles.css"')
    expect(srcDoc).not.toContain('src="./app.js"')
  })

  test("buildPreviewSrcDoc handles missing index.html gracefully", () => {
    const srcDoc = buildPreviewSrcDoc({
      "styles.css": "body { margin: 0; }"
    })

    expect(srcDoc).toContain("No <code>index.html</code> entry file found")
    expect(srcDoc).toContain("styles.css")
  })

  test("createZipBytes emits valid PKZIP signature and entry metadata", () => {
    const zip = createZipBytes({
      "index.html": "<h1>Hello</h1>",
      "css/app.css": "body {}"
    })

    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength)
    expect(view.getUint32(0, true)).toBe(0x04034b50)
    const text = new TextDecoder().decode(zip)
    expect(text).toContain("index.html")
    expect(text).toContain("css/app.css")
    expect(text).toContain("<h1>Hello</h1>")
  })
})
