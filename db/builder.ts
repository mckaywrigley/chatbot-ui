import { supabase } from "@/lib/supabase/browser-client"
import {
  BuilderFilesMap,
  BuilderMessageWithFragment
} from "@/lib/builder/types"
import { Json, Tables, TablesInsert, TablesUpdate } from "@/supabase/types"

export const getBuilderProjectById = async (projectId: string) => {
  const { data: project, error } = await supabase
    .from("builder_projects")
    .select("*")
    .eq("id", projectId)
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }

  return project
}

export const getBuilderProjectsByWorkspaceId = async (workspaceId: string) => {
  const { data: projects, error } = await supabase
    .from("builder_projects")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return projects || []
}

export const createBuilderProject = async (
  project: TablesInsert<"builder_projects">
) => {
  const { data: createdProject, error } = await supabase
    .from("builder_projects")
    .insert([project])
    .select("*")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return createdProject
}

export const updateBuilderProject = async (
  projectId: string,
  project: TablesUpdate<"builder_projects">
) => {
  const { data: updatedProject, error } = await supabase
    .from("builder_projects")
    .update(project)
    .eq("id", projectId)
    .select("*")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return updatedProject
}

export const deleteBuilderProject = async (projectId: string) => {
  const { error } = await supabase
    .from("builder_projects")
    .delete()
    .eq("id", projectId)

  if (error) {
    throw new Error(error.message)
  }

  return true
}

export const getBuilderMessagesByProjectId = async (
  projectId: string
): Promise<BuilderMessageWithFragment[]> => {
  const { data: messages, error } = await supabase
    .from("builder_messages")
    .select("*, builder_fragments(*)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true })

  if (error) {
    throw new Error(error.message)
  }

  return (messages || []).map(row => {
    const { builder_fragments, ...message } =
      row as Tables<"builder_messages"> & {
        builder_fragments?:
          | Tables<"builder_fragments">
          | Tables<"builder_fragments">[]
          | null
      }

    const fragment = Array.isArray(builder_fragments)
      ? builder_fragments[0] || null
      : builder_fragments || null

    return {
      ...message,
      fragment
    }
  })
}

export const createBuilderMessage = async (
  message: TablesInsert<"builder_messages">
) => {
  const { data: createdMessage, error } = await supabase
    .from("builder_messages")
    .insert([message])
    .select("*")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return createdMessage
}

export const createBuilderFragment = async (
  fragment: TablesInsert<"builder_fragments">
) => {
  const { data: createdFragment, error } = await supabase
    .from("builder_fragments")
    .insert([fragment])
    .select("*")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return createdFragment
}

export const updateBuilderFragmentFiles = async (
  fragmentId: string,
  files: BuilderFilesMap
) => {
  const { data: updatedFragment, error } = await supabase
    .from("builder_fragments")
    .update({ files: files as unknown as Json })
    .eq("id", fragmentId)
    .select("*")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return updatedFragment
}
