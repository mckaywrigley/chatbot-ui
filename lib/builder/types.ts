import { Tables } from "@/supabase/types"

export type BuilderFilesMap = Record<string, string>

export type TreeItem = string | [string, ...TreeItem[]]

export interface BuilderMessageWithFragment extends Tables<"builder_messages"> {
  fragment: Tables<"builder_fragments"> | null
}

export interface BuilderGenerationResult {
  title: string
  summary: string
  files: BuilderFilesMap
}

export interface BuilderGenerateRequest {
  projectId: string
  prompt: string
  model: string
  currentFiles?: BuilderFilesMap
  history?: Array<{
    role: "user" | "assistant"
    content: string
  }>
}

export interface BuilderGenerateResponse {
  message: Tables<"builder_messages">
  fragment: Tables<"builder_fragments"> | null
  error?: string
}

export function extractFilesMap(value: unknown): BuilderFilesMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {}
  }

  const out: BuilderFilesMap = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "string") {
      out[k] = v
    }
  }
  return out
}
