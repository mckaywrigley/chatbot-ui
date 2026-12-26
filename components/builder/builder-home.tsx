"use client"

import { Button } from "@/components/ui/button"
import { ChatbotUIContext } from "@/context/context"
import {
  createBuilderMessage,
  createBuilderProject,
  deleteBuilderProject,
  getBuilderProjectsByWorkspaceId
} from "@/db/builder"
import { generateProjectSlug } from "@/lib/builder/file-tree"
import { BUILDER_PROJECT_TEMPLATES } from "@/lib/builder/templates"
import {
  IconArrowUp,
  IconBrowser,
  IconLoader2,
  IconSparkles,
  IconTrash
} from "@tabler/icons-react"
import { formatDistanceToNow } from "date-fns"
import { useRouter } from "next/navigation"
import { useContext, useEffect, useState } from "react"
import TextareaAutosize from "react-textarea-autosize"
import { toast } from "sonner"
import { BuilderModelSelect } from "./builder-model-select"

interface BuilderHomeProps {
  workspaceId: string
}

export function BuilderHome({ workspaceId }: BuilderHomeProps) {
  const router = useRouter()
  const {
    profile,
    builderProjects,
    setBuilderProjects,
    availableHostedModels,
    availableOpenRouterModels
  } = useContext(ChatbotUIContext)

  const [prompt, setPrompt] = useState("")
  const [selectedModel, setSelectedModel] = useState("gpt-4o")
  const [isCreating, setIsCreating] = useState(false)
  const [schemaNotice, setSchemaNotice] = useState<string | null>(null)

  useEffect(() => {
    const preferredOrder = [
      "claude-3-5-sonnet-20240620",
      "gpt-4o",
      "gemini-1.5-pro-latest",
      "gemini-1.5-flash"
    ]
    const allAvailable = [
      ...availableHostedModels,
      ...availableOpenRouterModels
    ]
    if (allAvailable.length === 0) return

    const preferred = preferredOrder.find(id =>
      allAvailable.some(m => m.modelId === id)
    )
    if (preferred) {
      setSelectedModel(preferred)
    } else {
      setSelectedModel(allAvailable[0].modelId)
    }
  }, [availableHostedModels, availableOpenRouterModels])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const projects = await getBuilderProjectsByWorkspaceId(workspaceId)
        if (active) {
          setBuilderProjects(projects)
          setSchemaNotice(null)
        }
      } catch (error: any) {
        if (!active) return
        const msg = String(error?.message || "")
        if (
          msg.includes("builder_projects") ||
          msg.includes("does not exist")
        ) {
          setSchemaNotice(
            "Run the migration supabase/migrations/20261224000000_add_builder_projects.sql on your Supabase database to enable saving Website Builder projects."
          )
        }
      }
    })()

    return () => {
      active = false
    }
  }, [workspaceId, setBuilderProjects])

  const handleCreateProject = async () => {
    const trimmed = prompt.trim()
    if (!trimmed || isCreating) return

    if (!profile) {
      toast.error("Please sign in to create a website project.")
      return
    }

    setIsCreating(true)
    try {
      const project = await createBuilderProject({
        user_id: profile.user_id,
        workspace_id: workspaceId,
        name: generateProjectSlug(trimmed),
        model: selectedModel
      })

      await createBuilderMessage({
        user_id: profile.user_id,
        project_id: project.id,
        role: "user",
        type: "result",
        content: trimmed
      })

      setBuilderProjects(prev => [project, ...prev])
      router.push(`/${workspaceId}/builder/${project.id}?autoGenerate=1`)
    } catch (error: any) {
      toast.error(
        error?.message ||
          "Could not create project. Make sure the builder Supabase migration has been applied."
      )
      setIsCreating(false)
    }
  }

  const handleDelete = async (
    e: React.MouseEvent,
    projectId: string,
    name: string
  ) => {
    e.stopPropagation()
    try {
      await deleteBuilderProject(projectId)
      setBuilderProjects(prev => prev.filter(p => p.id !== projectId))
      toast.success(`Deleted "${name}"`)
    } catch (error: any) {
      toast.error(error?.message || "Failed to delete project")
    }
  }

  return (
    <div className="bg-background flex h-screen w-full flex-col overflow-y-auto">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-4 py-12 sm:px-6 lg:py-16">
        <div className="bg-primary/10 text-primary mb-4 flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-medium">
          <IconSparkles size={14} />
          AI Website Builder
        </div>

        <h1 className="text-center text-3xl font-bold tracking-tight sm:text-5xl">
          Build websites by chatting with AI
        </h1>

        <p className="text-muted-foreground mt-3 max-w-xl text-center text-sm sm:text-base">
          Describe your app or landing page. Preview it live in an isolated
          browser sandbox, edit the generated files, or export everything as a
          ZIP archive.
        </p>

        {schemaNotice && (
          <div className="mt-6 w-full max-w-3xl rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
            {schemaNotice}
          </div>
        )}

        <div className="bg-card focus-within:border-primary/60 mt-8 w-full max-w-3xl rounded-2xl border p-3 shadow-sm transition-colors">
          <TextareaAutosize
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                handleCreateProject()
              }
            }}
            minRows={3}
            maxRows={8}
            disabled={isCreating}
            placeholder="e.g. Build a responsive SaaS analytics dashboard with dark mode, revenue charts, and a searchable customers table..."
            className="w-full resize-none bg-transparent p-1 text-sm outline-none sm:text-base"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5">
            <BuilderModelSelect
              selectedModelId={selectedModel}
              onSelectModel={setSelectedModel}
            />

            <div className="flex items-center gap-2">
              <span className="text-muted-foreground hidden text-xs sm:inline">
                Ctrl/⌘ + Enter
              </span>
              <Button
                size="sm"
                className="gap-1.5 rounded-full px-4"
                disabled={isCreating || !prompt.trim()}
                onClick={handleCreateProject}
              >
                {isCreating ? (
                  <>
                    <IconLoader2 size={15} className="animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    Generate
                    <IconArrowUp size={15} />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex max-w-3xl flex-wrap justify-center gap-2">
          {BUILDER_PROJECT_TEMPLATES.map(template => (
            <button
              key={template.title}
              type="button"
              onClick={() => setPrompt(template.prompt)}
              className="bg-muted/50 hover:bg-accent hover:text-accent-foreground flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
            >
              <span>{template.emoji}</span>
              <span>{template.title}</span>
            </button>
          ))}
        </div>

        <div className="mt-14 w-full">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Your Websites ({builderProjects.length})
            </h2>
          </div>

          {builderProjects.length === 0 ? (
            <div className="text-muted-foreground rounded-2xl border border-dashed px-6 py-12 text-center text-sm">
              No website projects in this workspace yet. Pick a template or
              write a prompt above to launch your first one.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {builderProjects.map(project => (
                <div
                  key={project.id}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    router.push(`/${workspaceId}/builder/${project.id}`)
                  }
                  onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      router.push(`/${workspaceId}/builder/${project.id}`)
                    }
                  }}
                  className="bg-card hover:border-primary/60 group flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                      <IconBrowser size={20} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold">
                        {project.name}
                      </h3>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        {formatDistanceToNow(
                          new Date(project.updated_at || project.created_at),
                          { addSuffix: true }
                        )}
                      </p>
                      <p className="text-muted-foreground mt-1 truncate font-mono text-[11px]">
                        {project.model}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive size-7 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={e => handleDelete(e, project.id, project.name)}
                    title="Delete project"
                  >
                    <IconTrash size={15} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
