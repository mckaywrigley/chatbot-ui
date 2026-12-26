import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ChatbotUIContext } from "@/context/context"
import { deleteBuilderProject, updateBuilderProject } from "@/db/builder"
import { cn } from "@/lib/utils"
import { Tables } from "@/supabase/types"
import { IconBrowser, IconEdit, IconTrash } from "@tabler/icons-react"
import { useParams, useRouter } from "next/navigation"
import { FC, useContext, useState } from "react"
import { toast } from "sonner"

interface BuilderProjectItemProps {
  project: Tables<"builder_projects">
}

export const BuilderProjectItem: FC<BuilderProjectItemProps> = ({
  project
}) => {
  const { selectedWorkspace, setBuilderProjects, selectedBuilderProject } =
    useContext(ChatbotUIContext)
  const router = useRouter()
  const params = useParams()

  const isActive =
    params.projectId === project.id || selectedBuilderProject?.id === project.id

  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [name, setName] = useState(project.name)

  const handleOpen = () => {
    if (!selectedWorkspace) return
    router.push(`/${selectedWorkspace.id}/builder/${project.id}`)
  }

  const handleUpdate = async () => {
    const trimmed = name.trim()
    if (!trimmed) return
    try {
      const updated = await updateBuilderProject(project.id, { name: trimmed })
      setBuilderProjects(prev =>
        prev.map(p => (p.id === project.id ? updated : p))
      )
      setShowEditDialog(false)
    } catch (error: any) {
      toast.error(error?.message || "Failed to rename website project")
    }
  }

  const handleDelete = async () => {
    try {
      await deleteBuilderProject(project.id)
      setBuilderProjects(prev => prev.filter(p => p.id !== project.id))
      setShowDeleteDialog(false)
      if (isActive && selectedWorkspace) {
        router.push(`/${selectedWorkspace.id}/builder`)
      }
    } catch (error: any) {
      toast.error(error?.message || "Failed to delete website project")
    }
  }

  return (
    <div
      className={cn(
        "hover:bg-accent focus:bg-accent group flex w-full cursor-pointer items-center rounded p-2 hover:opacity-80 focus:outline-none",
        isActive && "bg-accent"
      )}
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={e => {
        if (e.key === "Enter") {
          e.stopPropagation()
          handleOpen()
        }
      }}
    >
      <IconBrowser className="shrink-0 opacity-80" size={22} />

      <div className="ml-3 flex-1 truncate text-sm font-semibold">
        {project.name}
      </div>

      <div
        onClick={e => {
          e.stopPropagation()
          e.preventDefault()
        }}
        className={cn(
          "ml-2 flex space-x-2",
          !isActive && "w-11 opacity-0 group-hover:opacity-100"
        )}
      >
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogTrigger asChild>
            <IconEdit className="hover:opacity-50" size={18} />
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Website Project</DialogTitle>
            </DialogHeader>
            <div className="space-y-1">
              <Label>Name</Label>
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter") handleUpdate()
                }}
              />
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setShowEditDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdate}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogTrigger asChild>
            <IconTrash className="hover:opacity-50" size={18} />
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete {project.name}</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this website project and all its
                generated versions?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="ghost"
                onClick={() => setShowDeleteDialog(false)}
              >
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDelete}>
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
