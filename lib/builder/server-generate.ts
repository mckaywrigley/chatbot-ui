import { CHAT_SETTING_LIMITS } from "@/lib/chat-setting-limits"
import { LLM_LIST } from "@/lib/models/llm/llm-list"
import { checkApiKey, getServerProfile } from "@/lib/server/server-chat-helpers"
import { LLMID, ModelProvider } from "@/types"
import Anthropic from "@anthropic-ai/sdk"
import { GoogleGenerativeAI } from "@google/generative-ai"
import OpenAI from "openai"
import {
  WEBSITE_BUILDER_SYSTEM_PROMPT,
  buildUserGenerationPrompt
} from "./prompts"
import { BuilderFilesMap } from "./types"

interface GenerateOptions {
  model: string
  prompt: string
  currentFiles?: BuilderFilesMap
  history?: Array<{ role: "user" | "assistant"; content: string }>
}

function resolveProvider(modelId: string): ModelProvider {
  const known = LLM_LIST.find(m => m.modelId === modelId)
  if (known) return known.provider

  if (modelId.includes("/")) return "openrouter"
  if (modelId.startsWith("claude")) return "anthropic"
  if (modelId.startsWith("gemini")) return "google"
  if (modelId.startsWith("mistral") || modelId.startsWith("open-mistral")) {
    return "mistral"
  }
  if (
    modelId.startsWith("llama") ||
    modelId.startsWith("mixtral") ||
    modelId.startsWith("gemma")
  ) {
    return "groq"
  }
  return "openai"
}

function getMaxTokens(modelId: string, fallback = 4096): number {
  const limits = CHAT_SETTING_LIMITS[modelId as LLMID]
  if (!limits) return fallback
  return Math.max(2048, Math.min(limits.MAX_TOKEN_OUTPUT_LENGTH, 8192))
}

function normalizeHistory(
  history: Array<{ role: "user" | "assistant"; content: string }>
): Array<{ role: "user" | "assistant"; content: string }> {
  const cleaned = history
    .filter(item => item.content && item.content.trim().length > 0)
    .slice(-8)

  const merged: Array<{ role: "user" | "assistant"; content: string }> = []
  for (const item of cleaned) {
    const content = item.content.trim()
    if (merged.length === 0) {
      if (item.role !== "user") continue
      merged.push({ role: "user", content })
      continue
    }

    const last = merged[merged.length - 1]
    if (last.role === item.role) {
      last.content = `${last.content}\n\n${content}`
    } else {
      merged.push({ role: item.role, content })
    }
  }

  while (merged.length > 0 && merged[merged.length - 1].role !== "assistant") {
    merged.pop()
  }

  return merged
}

export async function generateWebsiteRawOutput({
  model,
  prompt,
  currentFiles,
  history = []
}: GenerateOptions): Promise<string> {
  const profile = await getServerProfile()
  const provider = resolveProvider(model)
  const userMessage = buildUserGenerationPrompt(prompt, currentFiles)

  const trimmedHistory = normalizeHistory(history)

  if (provider === "anthropic") {
    checkApiKey(profile.anthropic_api_key, "Anthropic")

    const anthropic = new Anthropic({
      apiKey: profile.anthropic_api_key || ""
    })

    const messages: Anthropic.MessageParam[] = [
      ...trimmedHistory.map(m => ({
        role: m.role,
        content: m.content
      })),
      { role: "user", content: userMessage }
    ]

    const response = await anthropic.messages.create({
      model,
      system: WEBSITE_BUILDER_SYSTEM_PROMPT,
      messages,
      temperature: 0.3,
      max_tokens: getMaxTokens(model, 4096)
    })

    return response.content
      .filter(part => part.type === "text")
      .map(part => ("text" in part ? part.text : ""))
      .join("\n")
  }

  if (provider === "google") {
    checkApiKey(profile.google_gemini_api_key, "Google Gemini")

    const genAI = new GoogleGenerativeAI(profile.google_gemini_api_key || "")
    const googleModel = genAI.getGenerativeModel({
      model,
      systemInstruction: WEBSITE_BUILDER_SYSTEM_PROMPT
    })

    const chatHistory = trimmedHistory.map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    }))

    const chat = googleModel.startChat({
      history: chatHistory,
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: getMaxTokens(model, 8192)
      }
    })

    const result = await chat.sendMessage(userMessage)
    return result.response.text()
  }

  let client: OpenAI
  let requestMaxTokens: number | undefined = getMaxTokens(model, 4096)
  let supportsJsonFormat = false

  switch (provider) {
    case "groq":
      checkApiKey(profile.groq_api_key, "Groq")
      client = new OpenAI({
        apiKey: profile.groq_api_key || "",
        baseURL: "https://api.groq.com/openai/v1"
      })
      break

    case "mistral":
      checkApiKey(profile.mistral_api_key, "Mistral")
      client = new OpenAI({
        apiKey: profile.mistral_api_key || "",
        baseURL: "https://api.mistral.ai/v1"
      })
      break

    case "openrouter":
      checkApiKey(profile.openrouter_api_key, "OpenRouter")
      client = new OpenAI({
        apiKey: profile.openrouter_api_key || "",
        baseURL: "https://openrouter.ai/api/v1"
      })
      requestMaxTokens = undefined
      break

    case "perplexity":
      checkApiKey(profile.perplexity_api_key, "Perplexity")
      client = new OpenAI({
        apiKey: profile.perplexity_api_key || "",
        baseURL: "https://api.perplexity.ai"
      })
      break

    default:
      checkApiKey(profile.openai_api_key, "OpenAI")
      client = new OpenAI({
        apiKey: profile.openai_api_key || "",
        organization: profile.openai_organization_id || undefined
      })
      supportsJsonFormat =
        model.includes("gpt-4o") ||
        model.includes("turbo") ||
        model.includes("gpt-3.5-turbo")
      break
  }

  const openaiMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: WEBSITE_BUILDER_SYSTEM_PROMPT },
    ...trimmedHistory.map(m => ({
      role: m.role,
      content: m.content
    })),
    { role: "user", content: userMessage }
  ]

  const completion = await client.chat.completions.create({
    model,
    messages: openaiMessages,
    temperature: 0.3,
    max_tokens: requestMaxTokens,
    ...(supportsJsonFormat ? { response_format: { type: "json_object" } } : {})
  })

  return completion.choices[0]?.message?.content || ""
}
