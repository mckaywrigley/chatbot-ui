"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ChatbotUIContext } from "@/context/context"
import {
  createBuilderMessage,
  getBuilderMessagesByProjectId,
  getBuilderProjectById,
  updateBuilderFragmentFiles,
  updateBuilderProject
} from "@/db/builder"
import {
  BuilderFilesMap,
  BuilderGenerateResponse,
  BuilderMessageWithFragment,
  extractFilesMap
} from "@/lib/builder/types"
import { Tables } from "@/supabase/types"
import {
  IconArrowLeft,
  IconArrowUp,
  IconCheck,
  IconCode,
  IconEye,
  IconLoader2,
  IconPencil,
  IconPlus,
  IconSparkles
} from "@tabler/icons-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useCallback, useContext, useEffect, useRef, useState } from "react"
import TextareaAutosize from "react-textarea-autosize"
import { toast } from "sonner"
import { BuilderFileExplorer } from "./builder-file-explorer"
import { BuilderMessages } from "./builder-messages"
import { BuilderModelSelect } from "./builder-model-select"
import { BuilderPreview } from "./builder-preview"
import { ResizableSplit } from "./resizable-split"

interface BuilderProjectViewProps {
  workspaceId: string
  projectId: string
}

export function BuilderProjectView({
  workspaceId,
  projectId
}: BuilderProjectViewProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { setBuilderProjects, setSelectedBuilderProject, profile } =
    useContext(ChatbotUIContext)

  const [project, setProject] = useState<Tables<"builder_projects"> | null>(
    null
  )
  const [messages, setMessages] = useState<BuilderMessageWithFragment[]>([])
  const [activeFragment, setActiveFragment] =
    useState<Tables<"builder_fragments"> | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedModel, setSelectedModel] = useState("gpt-4o")
  const [promptInput, setPromptInput] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [activeTab, setActiveTab] = useState<"preview" | "code">("preview")
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState("")

  const autoGenTriggeredRef = useRef(false)

  const runGeneration = useCallback(
    async (
      promptText: string,
      modelId: string,
      historyMessages: BuilderMessageWithFragment[],
      baseFragment: Tables<"builder_fragments"> | null
    ) => {
      setIsGenerating(true)
      try {
        const currentFiles = baseFragment
          ? extractFilesMap(baseFragment.files)
          : undefined

        const history = historyMessages
          .filter(m => m.type === "result")
          .slice(-6)
          .map(m => ({
            role: m.role as "user" | "assistant",
            content: m.content
          }))

        const response = await fetch("/api/builder/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            projectId,
            prompt: promptText,
            model: modelId,
            currentFiles,
            history
          })
        })

        const payload = (await response.json()) as BuilderGenerateResponse

        if (payload.message) {
          const newMsg: BuilderMessageWithFragment = {
            ...payload.message,
            fragment: payload.fragment || null
          }
          setMessages(prev => [...prev, newMsg])
        }

        if (!response.ok || payload.error || !payload.fragment) {
          toast.error(payload.error || "Website generation failed")
          return
        }

        setActiveFragment(payload.fragment)
        setActiveTab("preview")
        toast.success(`Generated "${payload.fragment.title}"`)
      } catch (error: any) {
        toast.error(error?.message || "Failed to call generation API")
      } finally {
        setIsGenerating(false)
      }
    },
    [projectId]
  )

  useEffect(() => {
    let active = true
    ;(async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const [proj, msgs] = await Promise.all([
          getBuilderProjectById(projectId),
          getBuilderMessagesByProjectId(projectId)
        ])

        if (!active) return

        if (!proj) {
          setLoadError("Website project not found.")
          setLoading(false)
          return
        }

        setProject(proj)
        setSelectedBuilderProject(proj)
        setTitleDraft(proj.name)
        setSelectedModel(proj.model || "gpt-4o")
        setMessages(msgs)

        const latestWithFragment = [...msgs]
          .reverse()
          .find(m => Boolean(m.fragment))
        setActiveFragment(latestWithFragment?.fragment || null)
        setLoading(false)

        const shouldAutoGenerate =
          searchParams.get("autoGenerate") === "1" &&
          msgs.length === 1 &&
          msgs[0].role === "user" &&
          !autoGenTriggeredRef.current

        if (shouldAutoGenerate) {
          autoGenTriggeredRef.current = true
          router.replace(`/${workspaceId}/builder/${projectId}`)
          await runGeneration(msgs[0].content, proj.model || "gpt-4o", [], null)
        }
      } catch (error: any) {
        if (!active) return
        setLoadError(
          error?.message ||
            "Could not load builder project. Check database migrations."
        )
        setLoading(false)
      }
    })()

    return () => {
      active = false
    }
  }, [
    projectId,
    workspaceId,
    router,
    searchParams,
    runGeneration,
    setSelectedBuilderProject
  ])

  const handleSendFollowUp = async () => {
    const trimmed = promptInput.trim()
    if (!trimmed || !project || !profile || isGenerating) return

    setPromptInput("")
    try {
      const userMsg = await createBuilderMessage({
        user_id: profile.user_id,
        project_id: project.id,
        role: "user",
        type: "result",
        content: trimmed
      })

      const enriched: BuilderMessageWithFragment = {
        ...userMsg,
        fragment: null
      }

      const previousMessages = messages
      setMessages(prev => [...prev, enriched])

      await runGeneration(
        trimmed,
        selectedModel,
        previousMessages,
        activeFragment
      )
    } catch (error: any) {
      toast.error(error?.message || "Failed to send message")
    }
  }

  const handleRetryLastPrompt = async () => {
    const lastUser = [...messages].reverse().find(m => m.role === "user")
    if (!lastUser || isGenerating) return
    await runGeneration(
      lastUser.content,
      selectedModel,
      messages,
      activeFragment
    )
  }

  const handleSaveTitle = async () => {
    const trimmed = titleDraft.trim()
    if (!project || !trimmed) {
      setIsEditingTitle(false)
      setTitleDraft(project?.name || "")
      return
    }
    try {
      const updated = await updateBuilderProject(project.id, { name: trimmed })
      setProject(updated)
      setSelectedBuilderProject(updated)
      setBuilderProjects(prev =>
        prev.map(p => (p.id === updated.id ? updated : p))
      )
      setIsEditingTitle(false)
    } catch (error: any) {
      toast.error(error?.message || "Failed to rename project")
    }
  }

  const handleModelChange = async (modelId: string) => {
    setSelectedModel(modelId)
    if (!project) return
    try {
      const updated = await updateBuilderProject(project.id, { model: modelId })
      setProject(updated)
      setBuilderProjects(prev =>
        prev.map(p => (p.id === updated.id ? updated : p))
      )
    } catch {
      // Non-fatal: still use selectedModel in current session
    }
  }

  const handleSaveFiles = async (updatedFiles: BuilderFilesMap) => {
    if (!activeFragment) return
    const saved = await updateBuilderFragmentFiles(
      activeFragment.id,
      updatedFiles
    )
    setActiveFragment(saved)
    setMessages(prev =>
      prev.map(msg =>
        msg.fragment?.id === saved.id ? { ...msg, fragment: saved } : msg
      )
    )
  }

  if (loading) {
    return (
      <div className="text-muted-foreground flex h-screen w-full items-center justify-center gap-2 text-sm">
        <IconLoader2 className="animate-spin" size={18} />
        Loading website project...
      </div>
    )
  }

  if (loadError || !project) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-destructive max-w-md text-sm">
          {loadError || "Project not found."}
        </p>
        <Button
          variant="outline"
          onClick={() => router.push(`/${workspaceId}/builder`)}
        >
          <IconArrowLeft size={16} className="mr-2" />
          Back to Website Builder
        </Button>
      </div>
    )
  }

  const activeFiles = activeFragment
    ? extractFilesMap(activeFragment.files)
    : {}

  return (
    <div className="bg-background flex h-screen w-full flex-col overflow-hidden">
      <ResizableSplit
        defaultLeftPercent={36}
        minLeftPercent={25}
        maxLeftPercent={55}
        left={
          <div className="flex h-full min-h-0 flex-col border-b lg:border-b-0 lg:border-r">
            <header className="bg-muted/40 flex items-center gap-2 border-b px-3 py-2.5">
              <Button
                variant="ghost"
                size="icon"
                className="size-8 shrink-0"
                onClick={() => router.push(`/${workspaceId}/builder`)}
                title="All website projects"
              >
                <IconArrowLeft size={16} />
              </Button>

              {isEditingTitle ? (
                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <Input
                    value={titleDraft}
                    onChange={e => setTitleDraft(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") handleSaveTitle()
                      if (e.key === "Escape") {
                        setIsEditingTitle(false)
                        setTitleDraft(project.name)
                      }
                    }}
                    className="h-8 text-sm"
                    autoFocus
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    onClick={handleSaveTitle}
                  >
                    <IconCheck size={15} />
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditingTitle(true)}
                  className="hover:bg-accent group flex min-w-0 flex-1 items-center gap-1.5 rounded px-2 py-1 text-left"
                >
                  <span className="truncate text-sm font-semibold">
                    {project.name}
                  </span>
                  <IconPencil
                    size={13}
                    className="text-muted-foreground shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                  />
                </button>
              )}

              <Button
                variant="outline"
                size="icon"
                className="size-8 shrink-0"
                onClick={() => router.push(`/${workspaceId}/builder`)}
                title="New website project"
              >
                <IconPlus size={15} />
              </Button>
            </header>

            <BuilderMessages
              messages={messages}
              activeFragment={activeFragment}
              onSelectFragment={fragment => {
                setActiveFragment(fragment)
              }}
              isGenerating={isGenerating}
              onRetryLastPrompt={handleRetryLastPrompt}
            />

            <div className="border-t p-3">
              <div className="bg-muted/30 focus-within:border-primary/60 rounded-xl border p-2.5 transition-colors">
                <TextareaAutosize
                  value={promptInput}
                  onChange={e => setPromptInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault()
                      handleSendFollowUp()
                    }
                  }}
                  minRows={2}
                  maxRows={6}
                  disabled={isGenerating}
                  placeholder="Describe changes or new features to add..."
                  className="w-full resize-none bg-transparent text-sm outline-none"
                />

                <div className="mt-2 flex items-center justify-between gap-2">
                  <BuilderModelSelect
                    selectedModelId={selectedModel}
                    onSelectModel={handleModelChange}
                  />

                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground hidden text-[11px] sm:inline">
                      Ctrl/⌘ + Enter
                    </span>
                    <Button
                      size="icon"
                      className="size-8 rounded-full"
                      disabled={isGenerating || !promptInput.trim()}
                      onClick={handleSendFollowUp}
                    >
                      {isGenerating ? (
                        <IconLoader2 size={15} className="animate-spin" />
                      ) : (
                        <IconArrowUp size={15} />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        }
        right={
          <Tabs
            value={activeTab}
            onValueChange={val => setActiveTab(val as "preview" | "code")}
            className="flex h-full min-h-0 flex-col"
          >
            <div className="bg-muted/40 flex items-center justify-between border-b px-3 py-2">
              <TabsList className="h-8">
                <TabsTrigger value="preview" className="gap-1.5 text-xs">
                  <IconEye size={14} />
                  Preview
                </TabsTrigger>
                <TabsTrigger value="code" className="gap-1.5 text-xs">
                  <IconCode size={14} />
                  Code
                </TabsTrigger>
              </TabsList>

              {activeFragment && (
                <div className="text-muted-foreground hidden truncate px-2 text-xs sm:block">
                  Version:{" "}
                  <span className="text-foreground font-medium">
                    {activeFragment.title}
                  </span>
                </div>
              )}
            </div>

            <TabsContent
              value="preview"
              className="m-0 min-h-0 flex-1 overflow-hidden"
            >
              {activeFragment && Object.keys(activeFiles).length > 0 ? (
                <BuilderPreview
                  projectName={project.name}
                  files={activeFiles}
                  sandboxUrl={activeFragment.sandbox_url}
                />
              ) : (
                <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                  {isGenerating ? (
                    <>
                      <IconLoader2
                        className="text-primary animate-spin"
                        size={32}
                      />
                      <p className="text-sm font-medium">
                        Building your interactive preview...
                      </p>
                    </>
                  ) : (
                    <>
                      <IconSparkles size={32} className="opacity-50" />
                      <p className="text-sm">
                        Your generated website preview will appear here.
                      </p>
                    </>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent
              value="code"
              className="m-0 min-h-0 flex-1 overflow-hidden"
            >
              {activeFragment && Object.keys(activeFiles).length > 0 ? (
                <BuilderFileExplorer
                  files={activeFiles}
                  onSaveFiles={handleSaveFiles}
                />
              ) : (
                <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-2 text-sm">
                  <IconCode size={28} className="opacity-50" />
                  <p>Generated source files will appear here.</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        }
      />
    </div>
  )
}
