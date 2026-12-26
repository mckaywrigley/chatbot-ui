"use client"

import { ModelIcon } from "@/components/models/model-icon"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { ChatbotUIContext } from "@/context/context"
import { LLM_LIST } from "@/lib/models/llm/llm-list"
import { LLM, ModelProvider } from "@/types"
import { IconCheck, IconChevronDown } from "@tabler/icons-react"
import { useContext, useMemo } from "react"

interface BuilderModelSelectProps {
  selectedModelId: string
  onSelectModel: (modelId: string) => void
  className?: string
}

const FALLBACK_MODEL_IDS = [
  "gpt-4o",
  "claude-3-5-sonnet-20240620",
  "gemini-1.5-pro-latest",
  "gemini-1.5-flash"
]

export function BuilderModelSelect({
  selectedModelId,
  onSelectModel,
  className
}: BuilderModelSelectProps) {
  const { availableHostedModels, availableOpenRouterModels } =
    useContext(ChatbotUIContext)

  const options = useMemo<LLM[]>(() => {
    const configured = [...availableHostedModels, ...availableOpenRouterModels]
    if (configured.length > 0) {
      return configured
    }
    return LLM_LIST.filter(m => FALLBACK_MODEL_IDS.includes(m.modelId))
  }, [availableHostedModels, availableOpenRouterModels])

  const selected =
    options.find(m => m.modelId === selectedModelId) ||
    LLM_LIST.find(m => m.modelId === selectedModelId)

  const grouped = useMemo(() => {
    return options.reduce<Record<string, LLM[]>>((acc, item) => {
      if (!acc[item.provider]) acc[item.provider] = []
      acc[item.provider].push(item)
      return acc
    }, {})
  }, [options])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={
            className || "h-8 max-w-[220px] justify-between gap-2 px-2.5"
          }
        >
          <span className="flex items-center gap-1.5 truncate text-xs">
            <ModelIcon
              provider={(selected?.provider || "openai") as ModelProvider}
              width={16}
              height={16}
            />
            <span className="truncate">
              {selected?.modelName || selectedModelId}
            </span>
          </span>
          <IconChevronDown size={14} className="shrink-0 opacity-60" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        className="max-h-72 w-64 overflow-auto"
      >
        {availableHostedModels.length === 0 &&
          availableOpenRouterModels.length === 0 && (
            <>
              <DropdownMenuLabel className="text-muted-foreground text-[11px] font-normal">
                Add API keys in Profile Settings or .env.local to run
                generation.
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
            </>
          )}

        {Object.entries(grouped).map(([provider, models]) => (
          <div key={provider}>
            <DropdownMenuLabel className="text-xs uppercase opacity-70">
              {provider}
            </DropdownMenuLabel>
            {models.map(model => (
              <DropdownMenuItem
                key={model.modelId}
                onSelect={() => onSelectModel(model.modelId)}
                className="flex cursor-pointer items-center justify-between gap-2 text-xs"
              >
                <span className="flex items-center gap-2 truncate">
                  <ModelIcon provider={model.provider} width={16} height={16} />
                  <span className="truncate">{model.modelName}</span>
                </span>
                {model.modelId === selectedModelId && <IconCheck size={14} />}
              </DropdownMenuItem>
            ))}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
