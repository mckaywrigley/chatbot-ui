"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ToolkitCategory, ToolkitTool } from "@/lib/toolkit/parse-toolkit"
import { cn } from "@/lib/utils"
import {
  IconArrowLeft,
  IconExternalLink,
  IconSearch,
  IconTool,
  IconX
} from "@tabler/icons-react"
import Link from "next/link"
import { useMemo, useState } from "react"

interface ToolkitBrowserProps {
  categories: ToolkitCategory[]
}

function ToolCard({ tool }: { tool: ToolkitTool }) {
  return (
    <div className="bg-card hover:border-primary/50 flex h-full flex-col justify-between gap-3 rounded-xl border p-4 transition-colors">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {tool.url ? (
              <a
                href={tool.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary inline-flex items-center gap-1.5 text-sm font-semibold transition-colors"
              >
                <span className="truncate">{tool.name}</span>
                <IconExternalLink size={14} className="shrink-0 opacity-60" />
              </a>
            ) : (
              <span className="text-sm font-semibold">{tool.name}</span>
            )}
          </div>
          {tool.language && (
            <Badge
              variant="secondary"
              className="shrink-0 whitespace-nowrap text-[10px] font-medium"
            >
              {tool.language}
            </Badge>
          )}
        </div>

        <p className="text-muted-foreground text-xs leading-relaxed">
          {tool.description}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        {tool.license && (
          <Badge variant="outline" className="text-[10px] font-normal">
            {tool.license}
          </Badge>
        )}
        {tool.pricing && (
          <Badge variant="outline" className="text-[10px] font-normal">
            {tool.pricing}
          </Badge>
        )}
        {tool.features?.map(feature => (
          <Badge
            key={feature}
            variant="secondary"
            className="text-[10px] font-normal"
          >
            {feature}
          </Badge>
        ))}
      </div>
    </div>
  )
}

export function ToolkitBrowser({ categories }: ToolkitBrowserProps) {
  const [search, setSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedLicense, setSelectedLicense] = useState<string>("all")

  const totalTools = useMemo(
    () => categories.reduce((sum, cat) => sum + cat.tools.length, 0),
    [categories]
  )

  const licenses = useMemo(() => {
    const set = new Set<string>()
    for (const cat of categories) {
      for (const tool of cat.tools) {
        if (tool.license) set.add(tool.license)
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [categories])

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase()

    return categories
      .filter(cat => selectedCategory === "all" || cat.id === selectedCategory)
      .map(cat => {
        const tools = cat.tools.filter(tool => {
          if (selectedLicense !== "all" && tool.license !== selectedLicense) {
            return false
          }

          if (!query) return true

          const haystack = [
            tool.name,
            tool.description,
            tool.category,
            tool.group,
            tool.language || "",
            tool.license || "",
            tool.pricing || "",
            ...(tool.features || [])
          ]
            .join(" ")
            .toLowerCase()

          return haystack.includes(query)
        })

        return { ...cat, tools }
      })
      .filter(cat => cat.tools.length > 0)
  }, [categories, search, selectedCategory, selectedLicense])

  const matchCount = useMemo(
    () => filteredCategories.reduce((sum, cat) => sum + cat.tools.length, 0),
    [filteredCategories]
  )

  const hasFilters =
    Boolean(search.trim()) ||
    selectedCategory !== "all" ||
    selectedLicense !== "all"

  const resetFilters = () => {
    setSearch("")
    setSelectedCategory("all")
    setSelectedLicense("all")
  }

  return (
    <div className="bg-background min-h-screen w-full">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild className="-ml-2 h-8">
                <Link href="/">
                  <IconArrowLeft size={15} className="mr-1.5" />
                  Back
                </Link>
              </Button>
              <span className="bg-primary/10 text-primary inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium">
                <IconTool size={12} />
                Reference Directory
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              AI Engineering Toolkit
            </h1>
            <p className="text-muted-foreground text-sm">
              Browse {totalTools} curated libraries, frameworks, and platforms
              across {categories.length} categories.
            </p>
          </div>
        </div>

        <div className="bg-background/95 sticky top-0 z-10 -mx-4 space-y-3 border-b p-4 backdrop-blur sm:-mx-6 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <IconSearch
                size={16}
                className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search tools, descriptions, languages, licenses..."
                className="px-9"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2"
                >
                  <IconX size={15} />
                </button>
              )}
            </div>

            <select
              aria-label="Filter by license"
              value={selectedLicense}
              onChange={e => setSelectedLicense(e.target.value)}
              className="border-input bg-background ring-offset-background focus:ring-ring h-10 rounded-md border px-3 text-sm focus:outline-none focus:ring-2 sm:w-44"
            >
              <option value="all">All licenses</option>
              {licenses.map(license => (
                <option key={license} value={license}>
                  {license}
                </option>
              ))}
            </select>

            {hasFilters && (
              <Button
                variant="outline"
                size="sm"
                className="h-10 gap-1.5"
                onClick={resetFilters}
              >
                <IconX size={14} />
                Reset
              </Button>
            )}
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                selectedCategory === "all"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-muted/50 hover:bg-accent text-foreground"
              )}
            >
              All ({totalTools})
            </button>
            {categories.map(category => (
              <button
                key={category.id}
                type="button"
                onClick={() => setSelectedCategory(category.id)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  selectedCategory === category.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-muted/50 hover:bg-accent text-foreground"
                )}
              >
                {category.title} ({category.tools.length})
              </button>
            ))}
          </div>

          <div className="text-muted-foreground text-xs">
            Showing {matchCount} {matchCount === 1 ? "tool" : "tools"} in{" "}
            {filteredCategories.length}{" "}
            {filteredCategories.length === 1 ? "category" : "categories"}
          </div>
        </div>

        <div className="mt-8 space-y-10">
          {filteredCategories.length === 0 ? (
            <div className="text-muted-foreground flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center text-sm">
              <p>No tools matched your search or filter criteria.</p>
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            </div>
          ) : (
            filteredCategories.map(category => (
              <section key={category.id} className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                      {category.group}
                    </p>
                    <h2 className="text-lg font-semibold">{category.title}</h2>
                  </div>
                  <span className="text-muted-foreground text-xs">
                    {category.tools.length}{" "}
                    {category.tools.length === 1 ? "entry" : "entries"}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {category.tools.map(tool => (
                    <ToolCard key={tool.id} tool={tool} />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
