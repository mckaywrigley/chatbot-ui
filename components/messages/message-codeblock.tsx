import { BuilderPreview } from "@/components/builder/builder-preview"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog"
import { WithTooltip } from "@/components/ui/with-tooltip"
import { ChatbotUIContext } from "@/context/context"
import {
  createBuilderFragment,
  createBuilderMessage,
  createBuilderProject
} from "@/db/builder"
import {
  codeBlockToBuilderFiles,
  isBuilderImportableLanguage,
  isPreviewableWebLanguage
} from "@/lib/builder/chat-code-import"
import { generateProjectSlug } from "@/lib/builder/file-tree"
import { useCopyToClipboard } from "@/lib/hooks/use-copy-to-clipboard"
import { Json } from "@/supabase/types"
import {
  IconBrowser,
  IconCheck,
  IconCopy,
  IconDownload,
  IconEye,
  IconLoader2
} from "@tabler/icons-react"
import { useRouter } from "next/navigation"
import { FC, memo, useContext, useMemo, useState } from "react"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { oneDark } from "react-syntax-highlighter/dist/cjs/styles/prism"
import { toast } from "sonner"

interface MessageCodeBlockProps {
  language: string
  value: string
}

interface languageMap {
  [key: string]: string | undefined
}

export const programmingLanguages: languageMap = {
  javascript: ".js",
  python: ".py",
  java: ".java",
  c: ".c",
  cpp: ".cpp",
  "c++": ".cpp",
  "c#": ".cs",
  ruby: ".rb",
  php: ".php",
  swift: ".swift",
  "objective-c": ".m",
  kotlin: ".kt",
  typescript: ".ts",
  go: ".go",
  perl: ".pl",
  rust: ".rs",
  scala: ".scala",
  haskell: ".hs",
  lua: ".lua",
  shell: ".sh",
  sql: ".sql",
  html: ".html",
  css: ".css"
}

export const generateRandomString = (length: number, lowercase = false) => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXY3456789" // excluding similar looking characters like Z, 2, I, 1, O, 0
  let result = ""
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return lowercase ? result.toLowerCase() : result
}

export const MessageCodeBlock: FC<MessageCodeBlockProps> = memo(
  ({ language, value }) => {
    const router = useRouter()
    const { profile, selectedWorkspace, chatSettings, setBuilderProjects } =
      useContext(ChatbotUIContext)
    const { isCopied, copyToClipboard } = useCopyToClipboard({ timeout: 2000 })

    const [showPreview, setShowPreview] = useState(false)
    const [isOpeningBuilder, setIsOpeningBuilder] = useState(false)

    const canPreview = isPreviewableWebLanguage(language)
    const canOpenInBuilder = isBuilderImportableLanguage(language)

    const converted = useMemo(() => {
      if (!canOpenInBuilder) return null
      return codeBlockToBuilderFiles(language, value)
    }, [canOpenInBuilder, language, value])

    const downloadAsFile = () => {
      if (typeof window === "undefined") {
        return
      }
      const fileExtension = programmingLanguages[language] || ".file"
      const suggestedFileName = `file-${generateRandomString(
        3,
        true
      )}${fileExtension}`
      const fileName = window.prompt("Enter file name" || "", suggestedFileName)

      if (!fileName) {
        return
      }

      const blob = new Blob([value], { type: "text/plain" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.download = fileName
      link.href = url
      link.style.display = "none"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    }

    const onCopy = () => {
      if (isCopied) return
      copyToClipboard(value)
    }

    const handleOpenInBuilder = async () => {
      if (!converted || isOpeningBuilder) return

      if (!profile || !selectedWorkspace) {
        toast.error("Sign in to a workspace to open code in Website Builder.")
        return
      }

      setIsOpeningBuilder(true)
      try {
        const project = await createBuilderProject({
          user_id: profile.user_id,
          workspace_id: selectedWorkspace.id,
          name: generateProjectSlug(converted.title),
          model: chatSettings?.model || "gpt-4o"
        })

        await createBuilderMessage({
          user_id: profile.user_id,
          project_id: project.id,
          role: "user",
          type: "result",
          content: `Import ${language || "web"} code block from chat`
        })

        const assistantMessage = await createBuilderMessage({
          user_id: profile.user_id,
          project_id: project.id,
          role: "assistant",
          type: "result",
          content: converted.summary
        })

        await createBuilderFragment({
          user_id: profile.user_id,
          project_id: project.id,
          message_id: assistantMessage.id,
          title: converted.title,
          sandbox_url: null,
          files: converted.files as unknown as Json
        })

        setBuilderProjects(prev => [project, ...prev])
        setShowPreview(false)
        router.push(`/${selectedWorkspace.id}/builder/${project.id}`)
      } catch (error: any) {
        toast.error(
          error?.message ||
            "Could not open in Website Builder. Ensure the builder Supabase migration has been applied."
        )
      } finally {
        setIsOpeningBuilder(false)
      }
    }

    return (
      <div className="codeblock relative w-full bg-zinc-950 font-sans">
        <div className="flex w-full items-center justify-between bg-zinc-700 px-4 text-white">
          <span className="text-xs lowercase">{language}</span>
          <div className="flex items-center space-x-1">
            {canPreview && (
              <WithTooltip
                display={<div>Live preview</div>}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="hover:bg-zinc-800 focus-visible:ring-1 focus-visible:ring-slate-700 focus-visible:ring-offset-0"
                    onClick={() => setShowPreview(true)}
                  >
                    <IconEye size={16} />
                  </Button>
                }
              />
            )}

            {canOpenInBuilder && (
              <WithTooltip
                display={<div>Open in Website Builder</div>}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="hover:bg-zinc-800 focus-visible:ring-1 focus-visible:ring-slate-700 focus-visible:ring-offset-0"
                    onClick={handleOpenInBuilder}
                    disabled={isOpeningBuilder}
                  >
                    {isOpeningBuilder ? (
                      <IconLoader2 size={16} className="animate-spin" />
                    ) : (
                      <IconBrowser size={16} />
                    )}
                  </Button>
                }
              />
            )}

            <WithTooltip
              display={<div>Download file</div>}
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-zinc-800 focus-visible:ring-1 focus-visible:ring-slate-700 focus-visible:ring-offset-0"
                  onClick={downloadAsFile}
                >
                  <IconDownload size={16} />
                </Button>
              }
            />

            <WithTooltip
              display={<div>{isCopied ? "Copied!" : "Copy code"}</div>}
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-xs hover:bg-zinc-800 focus-visible:ring-1 focus-visible:ring-slate-700 focus-visible:ring-offset-0"
                  onClick={onCopy}
                >
                  {isCopied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                </Button>
              }
            />
          </div>
        </div>
        <SyntaxHighlighter
          language={language}
          style={oneDark}
          // showLineNumbers
          customStyle={{
            margin: 0,
            width: "100%",
            background: "transparent"
          }}
          codeTagProps={{
            style: {
              fontSize: "14px",
              fontFamily: "var(--font-mono)"
            }
          }}
        >
          {value}
        </SyntaxHighlighter>

        {canPreview && converted && (
          <Dialog open={showPreview} onOpenChange={setShowPreview}>
            <DialogContent className="flex h-[85vh] max-w-5xl flex-col gap-0 overflow-hidden p-0">
              <DialogHeader className="flex flex-row items-center justify-between space-y-0 border-b px-4 py-3 pr-12">
                <DialogTitle className="text-sm font-semibold">
                  {converted.title}
                </DialogTitle>
                <Button
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  onClick={handleOpenInBuilder}
                  disabled={isOpeningBuilder}
                >
                  {isOpeningBuilder ? (
                    <IconLoader2 size={14} className="animate-spin" />
                  ) : (
                    <IconBrowser size={14} />
                  )}
                  Open in Website Builder
                </Button>
              </DialogHeader>
              <div className="min-h-0 flex-1 overflow-hidden">
                <BuilderPreview
                  projectName={language || "chat-preview"}
                  files={converted.files}
                />
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    )
  }
)

MessageCodeBlock.displayName = "MessageCodeBlock"
