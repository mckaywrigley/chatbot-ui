import { BuilderFilesMap } from "./types"

const PREVIEWABLE_LANGUAGES = new Set([
  "html",
  "htm",
  "svg",
  "css",
  "js",
  "javascript"
])

const BUILDER_IMPORT_LANGUAGES = new Set([
  ...PREVIEWABLE_LANGUAGES,
  "jsx",
  "tsx",
  "ts",
  "typescript"
])

export function isPreviewableWebLanguage(language: string): boolean {
  return PREVIEWABLE_LANGUAGES.has(language.trim().toLowerCase())
}

export function isBuilderImportableLanguage(language: string): boolean {
  return BUILDER_IMPORT_LANGUAGES.has(language.trim().toLowerCase())
}

function wrapHtmlSnippet(snippet: string): string {
  if (/<!doctype html>|<html[\s>]/i.test(snippet)) {
    return snippet
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Live Preview</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body {
      margin: 0;
      padding: 1.5rem;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
  </style>
</head>
<body>
${snippet}
</body>
</html>`
}

export function codeBlockToBuilderFiles(
  language: string,
  code: string
): { title: string; files: BuilderFilesMap; summary: string } {
  const normalized = language.trim().toLowerCase()

  if (normalized === "html" || normalized === "htm") {
    return {
      title: "Imported HTML Snippet",
      summary: "Imported HTML code block from chat into Website Builder.",
      files: {
        "index.html": wrapHtmlSnippet(code)
      }
    }
  }

  if (normalized === "svg") {
    return {
      title: "Imported SVG Graphic",
      summary:
        "Imported SVG graphic from chat with a centered preview wrapper.",
      files: {
        "graphic.svg": code,
        "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SVG Preview</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: #f8fafc;
      padding: 2rem;
      box-sizing: border-box;
    }
    svg {
      max-width: 100%;
      height: auto;
    }
  </style>
</head>
<body>
${code}
</body>
</html>`
      }
    }
  }

  if (normalized === "css") {
    return {
      title: "Imported Stylesheet",
      summary: "Imported CSS from chat alongside a starter HTML preview page.",
      files: {
        "styles.css": code,
        "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CSS Preview</title>
  <link rel="stylesheet" href="./styles.css" />
</head>
<body>
  <main class="container">
    <h1>CSS Preview</h1>
    <p>Ask the Website Builder AI to tailor this HTML markup to your stylesheet.</p>
    <button type="button" class="btn">Sample Button</button>
  </main>
</body>
</html>`
      }
    }
  }

  if (normalized === "js" || normalized === "javascript") {
    return {
      title: "Imported JavaScript",
      summary:
        "Imported JavaScript from chat with an interactive starter HTML harness and console output panel.",
      files: {
        "app.js": code,
        "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>JavaScript Preview</title>
  <style>
    body {
      margin: 0;
      padding: 1.5rem;
      font-family: system-ui, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
    }
    #console-output {
      margin-top: 1rem;
      padding: 1rem;
      border-radius: 0.75rem;
      background: #1e293b;
      border: 1px solid #334155;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.875rem;
      white-space: pre-wrap;
    }
    .log-error { color: #f87171; }
  </style>
</head>
<body>
  <div id="app"></div>
  <div id="console-output"></div>
  <script>
    (function () {
      const output = document.getElementById("console-output");
      const write = (args, isError) => {
        const line = document.createElement("div");
        if (isError) line.className = "log-error";
        line.textContent = args.map(a => {
          if (typeof a === "string") return a;
          try { return JSON.stringify(a, null, 2); } catch { return String(a); }
        }).join(" ");
        output.appendChild(line);
      };
      const origLog = console.log.bind(console);
      console.log = (...args) => { origLog(...args); write(args, false); };
      window.addEventListener("error", (e) => write([e.message], true));
    })();
  </script>
  <script src="./app.js" defer></script>
</body>
</html>`
      }
    }
  }

  const ext =
    normalized === "tsx"
      ? "tsx"
      : normalized === "jsx"
        ? "jsx"
        : normalized === "ts" || normalized === "typescript"
          ? "ts"
          : "txt"

  return {
    title: `Imported ${ext.toUpperCase()} Component`,
    summary: `Imported ${ext.toUpperCase()} code from chat into Website Builder. Ask the AI to convert it into a runnable static preview.`,
    files: {
      [`src/Component.${ext}`]: code,
      "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Component Imported</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: system-ui, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      padding: 1.5rem;
    }
    .card {
      max-width: 520px;
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 1.5rem;
    }
    code {
      background: #f1f5f9;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
    }
  </style>
</head>
<body>
  <div class="card">
    <h2>Source imported to <code>src/Component.${ext}</code></h2>
    <p>Switch to the <strong>Code</strong> tab to inspect it, or ask the AI assistant on the left to convert it into a full interactive HTML/CSS/JS preview.</p>
  </div>
</body>
</html>`
    }
  }
}
