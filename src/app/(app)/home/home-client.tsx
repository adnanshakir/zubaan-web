"use client"

import Link from "next/link"
import { CheckIcon, LockKeyholeIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { ErrorCard } from "@/components/error-card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useApi } from "@/hooks/use-api"
import { api } from "@/lib/api/client"
import type { ChapterLessonRole, ChapterListItem, Level } from "@/lib/api/types"
import { cn } from "@/lib/utils"

const LEVELS = {
  beginner: { label: "Beginner", band: "A1" },
  elementary: { label: "Elementary", band: "A2" },
  intermediate: { label: "Intermediate", band: "B1" },
  advanced: { label: "Advanced", band: "B2" },
} satisfies Record<Level, { label: string; band: string }>

const ROLES: Record<ChapterLessonRole, string> = {
  meet: "Meet",
  build: "Build",
  speak: "Speak",
  challenge: "Challenge",
}

const STATUS = { locked: "Locked", available: "Available", completed: "Passed" } as const

async function loadPath() {
  const [home, chapters] = await Promise.all([api.home(), api.chapters()])
  return { home, chapters }
}

export default function HomeClient() {
  const { data, loading, error, reload } = useApi(loadPath)
  const [expanded, setExpanded] = useState<string | null>(null)

  if (error) return <ErrorCard error={error} onRetry={reload} />
  if (loading || !data) {
    return (
      <div className="space-y-8" aria-label="Loading learning path">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="mx-auto size-24 rounded-full" />
        <Skeleton className="mx-auto size-24 rounded-full" />
      </div>
    )
  }

  const { home, chapters } = data
  const groups = new Map<Level, { chapter: ChapterListItem; number: number }[]>()
  chapters.forEach((chapter, index) => {
    const nodes = groups.get(chapter.level) ?? []
    nodes.push({ chapter, number: index + 1 })
    groups.set(chapter.level, nodes)
  })

  return (
    <div className="space-y-6">
      <h1 className="text-base font-medium">Hi, {home.greetingName}</h1>

      {!home.placementDone ? (
        <section className="flex items-center justify-between gap-4 rounded-xl border border-border p-4">
          <h2 className="text-sm font-medium">Find your starting level</h2>
          <Button asChild variant="indigo">
            <Link href="/placement">Take the test</Link>
          </Button>
        </section>
      ) : null}

      {home.review.available ? (
        <section className="flex items-center justify-between gap-4 rounded-xl border border-border p-4">
          <div>
            <h2 className="text-sm font-medium">Review</h2>
            <p className="text-sm text-muted-foreground">
              {home.review.dueCount} {home.review.dueCount === 1 ? "item" : "items"} due
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/review/play">Start review</Link>
          </Button>
        </section>
      ) : null}

      {groups.size === 0 ? <p className="text-sm text-muted-foreground">No chapters yet.</p> : null}
      {[...groups].map(([level, nodes]) => (
        <section key={level} aria-labelledby={`level-${level}`}>
          <h2
            id={`level-${level}`}
            className="border-b border-border pb-2 text-xs text-muted-foreground"
          >
            {LEVELS[level].label} &middot; {LEVELS[level].band}
          </h2>
          <ol className="mt-5">
            {nodes.map(({ chapter, number }) => (
              <li key={chapter.slug} className="group">
                <ChapterNode
                  chapter={chapter}
                  number={number}
                  expanded={expanded === chapter.slug}
                  onToggle={() => setExpanded(expanded === chapter.slug ? null : chapter.slug)}
                />
                <div aria-hidden className="mx-auto my-2 h-6 w-px bg-border group-last:hidden" />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}

function ChapterNode({
  chapter,
  number,
  expanded,
  onToggle,
}: {
  chapter: ChapterListItem
  number: number
  expanded: boolean
  onToggle: () => void
}) {
  const panelId = `chapter-${chapter.slug}-lessons`
  const locked = chapter.status === "locked"
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!expanded) return
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    panelRef.current?.scrollIntoView({
      behavior: reducedMotion ? "instant" : "smooth",
      block: "nearest",
    })
  }, [expanded])

  return (
    <>
      <button
        type="button"
        aria-controls={panelId}
        aria-expanded={expanded}
        aria-current={chapter.isCurrent ? "step" : undefined}
        aria-label={`${chapter.title}, ${chapter.passedLessons} of ${chapter.lessons.length} lessons passed${locked ? ", locked" : chapter.completed ? ", completed" : ""}`}
        onClick={onToggle}
        className="mx-auto flex w-full max-w-60 cursor-pointer flex-col items-center gap-1.5 rounded-xl px-2 py-1 text-center outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
      >
        <span
          className={cn(
            "relative grid size-20 place-items-center rounded-full",
            chapter.isCurrent ? "bg-violet-500/15 text-violet-300" : "text-foreground",
            locked && "text-muted-foreground",
          )}
        >
          <svg aria-hidden viewBox="0 0 80 80" className="absolute inset-0 size-full">
            {chapter.lessons.map((lesson, index) => {
              const arc = {
                cx: 40,
                cy: 40,
                r: 34,
                pathLength: 100,
                fill: "none",
                strokeDasharray: "21 79",
                transform: `rotate(${-83 + 90 * index} 40 40)`,
              }
              return (
                <g key={lesson.order}>
                  <circle
                    {...arc}
                    strokeWidth="5"
                    className={cn(
                      lesson.status === "completed"
                        ? "stroke-violet-400"
                        : lesson.status === "locked"
                          ? "stroke-muted"
                          : "stroke-violet-300",
                    )}
                  />
                  {lesson.status === "available" ? (
                    <circle {...arc} strokeWidth="2.5" className="stroke-background" />
                  ) : null}
                </g>
              )
            })}
          </svg>
          {chapter.completed ? (
            <CheckIcon aria-hidden className="size-6" />
          ) : locked ? (
            <LockKeyholeIcon aria-hidden className="size-5" />
          ) : (
            <span aria-hidden className="text-xl font-semibold tabular-nums">
              {number}
            </span>
          )}
        </span>
        <span
          className={cn(
            "text-sm font-medium",
            chapter.isCurrent && "text-violet-300",
            locked && "text-muted-foreground",
          )}
        >
          {chapter.title}
        </span>
        {chapter.skippedBelowStart ? (
          <span className="text-xs text-muted-foreground">Skipped</span>
        ) : null}
      </button>

      <div
        ref={panelRef}
        id={panelId}
        hidden={!expanded}
        className="mt-3 scroll-mt-6 scroll-mb-[var(--app-content-bottom-space)] rounded-xl border border-border px-3"
      >
        <ol className="divide-y divide-border">
          {chapter.lessons.map((lesson) => {
            const action = lesson.status === "completed" ? "Practice again" : "Start"
            return (
              <li key={lesson.order} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium">
                    {ROLES[lesson.role]}{" "}
                    <span className="font-normal text-muted-foreground">
                      &middot; {lesson.title}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {STATUS[lesson.status]}
                    {lesson.bestScore !== null ? <> &middot; Best {lesson.bestScore}%</> : null}
                  </p>
                </div>
                {lesson.status === "locked" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled
                    aria-label={`Start ${ROLES[lesson.role]}`}
                  >
                    Start
                  </Button>
                ) : (
                  <Button
                    asChild
                    size="sm"
                    variant={lesson.status === "available" ? "indigo" : "outline"}
                  >
                    <Link
                      aria-label={`${action}: ${ROLES[lesson.role]}`}
                      href={`/chapters/${encodeURIComponent(chapter.slug)}/${lesson.order}/play`}
                    >
                      {action}
                    </Link>
                  </Button>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </>
  )
}
