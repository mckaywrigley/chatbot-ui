"use client"

import { BuilderHome } from "@/components/builder/builder-home"
import { useParams } from "next/navigation"

export default function BuilderPage() {
  const params = useParams()
  const workspaceId = params.workspaceid as string

  return <BuilderHome workspaceId={workspaceId} />
}
