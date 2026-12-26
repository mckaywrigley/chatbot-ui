"use client"

import { Button } from "@/components/ui/button"
import { WithTooltip } from "@/components/ui/with-tooltip"
import {
  convertFilesToTreeItems,
  getLanguageFromExtension
} from "@/lib/builder/file-tree"
import { BuilderFilesMap, TreeItem } from "@/lib/builder/types"
import { cn } from "@/lib/utils"
import {
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconCopy,
  IconDeviceFloppy,
  IconEdit,
  IconEye,
  IconFileCode,
  IconFolder
} from "@tabler/icons-react"
import { useEffect, useMemo, useState } from "react"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { oneDark } from "react-syntax-highlighter/dist/cjs/styles/prism"
import { toast } from "sonner"

interface BuilderFileExplorerProps {
  files: BuilderFilesMap
  onSaveFiles?: (updatedFiles: BuilderFilesMap) => Promise<void> | void
}

interface TreeNodeViewProps {
  item: TreeItem
  parentPath: string
  selectedFile: string | null
  onSelect: (path: string) => void
  depth: number
}

function TreeNodeView({
  item,
  parentPath,
  selectedFile,
  onSelect,
  depth
}: TreeNodeViewProps) {
  const [open, setOpen] = useState(true)

  if (typeof item === "string") {
    const fullPath = parentPath ? `${parentPath}/${item}` : item
    const isSelected = selectedFile === fullPath

    return (
      <button
        type="button"
        onClick={() => onSelect(fullPath)}
        className={cn(
          "hover:bg-accent flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-left text-xs transition-colors",
          isSelected && "bg-accent text-accent-foreground font-medium"
        )}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        <IconFileCode size={14} className="shrink-0 opacity-70" />
        <span className="truncate">{item}</span>
      </button>
    )
  }

  const [folderName, ...children] = item
  const folderPath = parentPath ? `${parentPath}/${folderName}` : folderName

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className="hover:bg-accent flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-left text-xs font-medium transition-colors"
        style={{ paddingLeft: `${depth * 12 + 6}px` }}
      >
        {open ? (
          <IconChevronDown size={13} className="shrink-0 opacity-70" />
        ) : (
          <IconChevronRight size={13} className="shrink-0 opacity-70" />
        )}
        <IconFolder size={14} className="shrink-0 opacity-70" />
        <span className="truncate">{folderName}</span>
      </button>

      {open && (
        <div>
          {children.map((child, idx) => (
            <TreeNodeView
              key={`${folderPath}-${idx}`}
              item={child}
              parentPath={folderPath}
              selectedFile={selectedFile}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function BuilderFileExplorer({
  files,
  onSaveFiles
}: BuilderFileExplorerProps) {
  const fileKeys = useMemo(() => Object.keys(files).sort(), [files])
  const [selectedFile, setSelectedFile] = useState<string | null>(
    fileKeys.includes("index.html") ? "index.html" : fileKeys[0] || null
  )
  const [copied, setCopied] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!selectedFile || files[selectedFile] === undefined) {
      setSelectedFile(
        fileKeys.includes("index.html") ? "index.html" : fileKeys[0] || null
      )
    }
  }, [files, fileKeys, selectedFile])

  useEffect(() => {
    if (selectedFile && files[selectedFile] !== undefined) {
      setDraft(files[selectedFile])
    }
  }, [selectedFile, files])

  const treeData = useMemo(() => convertFilesToTreeItems(files), [files])

  const handleCopy = async () => {
    if (!selectedFile || files[selectedFile] === undefined) return
    await navigator.clipboard.writeText(files[selectedFile])
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleSave = async () => {
    if (!selectedFile || !onSaveFiles) return
    setIsSaving(true)
    try {
      await onSaveFiles({
        ...files,
        [selectedFile]: draft
      })
      toast.success(`Saved ${selectedFile}`)
    } catch (err: any) {
      toast.error(err?.message || "Failed to save file")
    } finally {
      setIsSaving(false)
    }
  }

  const activeContent = selectedFile ? files[selectedFile] ?? "" : ""
  const hasUnsavedChanges = isEditing && draft !== activeContent

  return (
    <div className="flex size-full min-h-0 flex-col sm:flex-row">
      <div className="bg-muted/30 max-h-48 w-full shrink-0 overflow-auto border-b p-2 sm:max-h-none sm:w-56 sm:border-b-0 sm:border-r">
        <div className="text-muted-foreground mb-2 px-2 text-[11px] font-semibold uppercase tracking-wide">
          Files ({fileKeys.length})
        </div>
        <div className="space-y-0.5">
          {treeData.map((item, idx) => (
            <TreeNodeView
              key={`root-${idx}`}
              item={item}
              parentPath=""
              selectedFile={selectedFile}
              onSelect={path => {
                setSelectedFile(path)
                setIsEditing(false)
              }}
              depth={0}
            />
          ))}
        </div>
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {selectedFile ? (
          <>
            <div className="bg-muted/40 flex items-center justify-between gap-2 border-b px-3 py-2">
              <div className="truncate font-mono text-xs">
                {selectedFile.split("/").map((segment, index, arr) => (
                  <span key={`${segment}-${index}`}>
                    <span
                      className={
                        index === arr.length - 1
                          ? "text-foreground font-semibold"
                          : "text-muted-foreground"
                      }
                    >
                      {segment}
                    </span>
                    {index < arr.length - 1 && (
                      <span className="text-muted-foreground mx-1">/</span>
                    )}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                {onSaveFiles && (
                  <>
                    <Button
                      size="sm"
                      variant={isEditing ? "secondary" : "outline"}
                      className="h-7 gap-1 px-2 text-xs"
                      onClick={() => {
                        if (isEditing) {
                          setDraft(activeContent)
                        }
                        setIsEditing(prev => !prev)
                      }}
                    >
                      {isEditing ? (
                        <>
                          <IconEye size={13} />
                          View
                        </>
                      ) : (
                        <>
                          <IconEdit size={13} />
                          Edit
                        </>
                      )}
                    </Button>

                    {isEditing && (
                      <Button
                        size="sm"
                        className="h-7 gap-1 px-2 text-xs"
                        disabled={!hasUnsavedChanges || isSaving}
                        onClick={handleSave}
                      >
                        <IconDeviceFloppy size={13} />
                        {isSaving ? "Saving..." : "Save"}
                      </Button>
                    )}
                  </>
                )}

                <WithTooltip
                  display={<div>{copied ? "Copied!" : "Copy file"}</div>}
                  trigger={
                    <Button
                      size="icon"
                      variant="outline"
                      className="size-7"
                      onClick={handleCopy}
                    >
                      {copied ? (
                        <IconCheck size={14} />
                      ) : (
                        <IconCopy size={14} />
                      )}
                    </Button>
                  }
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-auto bg-[#282c34]">
              {isEditing ? (
                <textarea
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  spellCheck={false}
                  aria-label={`Edit ${selectedFile}`}
                  className="size-full min-h-[300px] resize-none bg-[#282c34] p-4 font-mono text-[13px] leading-relaxed text-zinc-100 focus:outline-none"
                />
              ) : (
                <SyntaxHighlighter
                  language={getLanguageFromExtension(selectedFile)}
                  style={oneDark}
                  showLineNumbers
                  customStyle={{
                    margin: 0,
                    minHeight: "100%",
                    fontSize: "13px",
                    background: "transparent"
                  }}
                >
                  {activeContent}
                </SyntaxHighlighter>
              )}
            </div>
          </>
        ) : (
          <div className="text-muted-foreground flex h-full items-center justify-center text-sm">
            Select a file to inspect its code
          </div>
        )}
      </div>
    </div>
  )
}
