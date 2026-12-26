import { createOptionalSandboxUrl } from "@/lib/builder/e2b"
import { parseGeneratedWebsiteOutput } from "@/lib/builder/file-tree"
import { generateWebsiteRawOutput } from "@/lib/builder/server-generate"
import { createClient } from "@/lib/supabase/server"
import { Database, Json } from "@/supabase/types"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { z } from "zod"

const generateRequestSchema = z.object({
  projectId: z.string().uuid("Valid projectId is required"),
  prompt: z
    .string()
    .trim()
    .min(1, "Prompt is required")
    .max(8000, "Prompt is too long"),
  model: z.string().trim().min(1, "Model is required").max(200),
  currentFiles: z.record(z.string()).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string()
      })
    )
    .optional()
})

export async function POST(request: Request) {
  const cookieStore = cookies()
  const supabase = createClient(cookieStore) as ReturnType<
    typeof createClient
  > &
    import("@supabase/supabase-js").SupabaseClient<Database>

  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { error: "Authentication required. Please sign in first." },
      { status: 401 }
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  const parsedInput = generateRequestSchema.safeParse(body)
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        error:
          parsedInput.error.issues[0]?.message || "Invalid generation request"
      },
      { status: 400 }
    )
  }

  const { projectId, prompt, model, currentFiles, history } = parsedInput.data

  // Verify the project exists and belongs to the signed-in user
  const { data: project, error: projectError } = await supabase
    .from("builder_projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", user.id)
    .maybeSingle()

  if (projectError || !project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 })
  }

  try {
    const rawOutput = await generateWebsiteRawOutput({
      model,
      prompt,
      currentFiles,
      history
    })

    const generated = parseGeneratedWebsiteOutput(rawOutput)

    if (!generated || Object.keys(generated.files).length === 0) {
      const { data: errMessage } = await supabase
        .from("builder_messages")
        .insert([
          {
            user_id: user.id,
            project_id: projectId,
            role: "assistant",
            type: "error",
            content:
              "The model did not return valid website files. Please try again or pick a stronger coding model (e.g., GPT-4o or Claude 3.5 Sonnet)."
          }
        ])
        .select("*")
        .single()

      return NextResponse.json(
        {
          message: errMessage,
          fragment: null,
          error: "Could not parse website files from model response."
        },
        { status: 422 }
      )
    }

    const sandboxUrl = await createOptionalSandboxUrl(
      projectId,
      generated.files
    )

    const { data: assistantMessage, error: messageError } = await supabase
      .from("builder_messages")
      .insert([
        {
          user_id: user.id,
          project_id: projectId,
          role: "assistant",
          type: "result",
          content: generated.summary
        }
      ])
      .select("*")
      .single()

    if (messageError || !assistantMessage) {
      throw new Error(
        messageError?.message || "Failed to save assistant message"
      )
    }

    const { data: fragment, error: fragmentError } = await supabase
      .from("builder_fragments")
      .insert([
        {
          user_id: user.id,
          project_id: projectId,
          message_id: assistantMessage.id,
          title: generated.title,
          sandbox_url: sandboxUrl,
          files: generated.files as unknown as Json
        }
      ])
      .select("*")
      .single()

    if (fragmentError) {
      throw new Error(fragmentError.message)
    }

    await supabase
      .from("builder_projects")
      .update({
        model,
        updated_at: new Date().toISOString()
      })
      .eq("id", projectId)
      .eq("user_id", user.id)

    return NextResponse.json({
      message: assistantMessage,
      fragment
    })
  } catch (error: any) {
    let errorMessage = error?.message || "Website generation failed"
    const status = typeof error?.status === "number" ? error.status : 500

    if (errorMessage.toLowerCase().includes("api key not found")) {
      errorMessage = `${errorMessage}. Add it in Profile Settings or your server environment variables.`
    }

    // Persist an error message row so the user sees feedback in the thread
    const { data: errMessage } = await supabase
      .from("builder_messages")
      .insert([
        {
          user_id: user.id,
          project_id: projectId,
          role: "assistant",
          type: "error",
          content: errorMessage
        }
      ])
      .select("*")
      .single()

    return NextResponse.json(
      {
        message: errMessage || null,
        fragment: null,
        error: errorMessage
      },
      { status }
    )
  }
}
