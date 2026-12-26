"use client"

import { BuilderProjectView } from "@/components/builder/builder-project-view"
import { useParams } from "next/navigation"

export default function BuilderProjectPage() {
  const params = useParams()
  const workspaceId = params.workspaceid as string
  const projectId = params.projectId as string

  return <BuilderProjectView workspaceId={workspaceId} projectId={projectId} />
}
