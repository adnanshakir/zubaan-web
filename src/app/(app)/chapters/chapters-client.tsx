"use client"

import Link from "next/link"
import { api } from "@/lib/api/client"
import { useApi } from "@/hooks/use-api"
import { PageHeader } from "@/components/page-header"
import { ErrorCard } from "@/components/error-card"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export default function ChaptersClient() {
  const { data: chapters, error, loading, reload } = useApi(api.chapters)
  const {
    data: review,
    error: reviewError,
    loading: reviewLoading,
    reload: reloadReview,
  } = useApi(api.review)

  return (
    <div className="mx-auto w-full max-w-[var(--flow-width)]">
      <PageHeader title="Chapters" description="Try the generated lessons." />
      <div className="mt-6 flex flex-col gap-4">
        <Card className="gap-3 rounded-2xl p-5 shadow-none">
          <h2 className="text-lg font-medium">Review</h2>
          {reviewLoading ? (
            <Skeleton className="h-8" />
          ) : reviewError ? (
            <ErrorCard error={reviewError} onRetry={reloadReview} />
          ) : review?.available ? (
            <>
              <p className="text-sm text-muted-foreground">{review.dueCount} items due</p>
              <Button variant="indigo" asChild>
                <Link href="/review/play">Start</Link>
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Nothing to review yet</p>
          )}
        </Card>
        {loading ? (
          <>
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </>
        ) : error ? (
          <ErrorCard error={error} onRetry={reload} />
        ) : chapters?.length ? (
          chapters.map((chapter) => (
            <Card
              key={chapter.slug}
              className={`gap-4 rounded-2xl p-5 shadow-none ${chapter.isCurrent ? "border-indigo-500/70" : ""}`}
            >
              <div>
                <h2 className="text-lg font-medium">{chapter.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{chapter.canDo}</p>
                <p className="mt-1 text-xs font-medium text-muted-foreground capitalize">
                  {chapter.isCurrent ? "Current chapter · " : ""}
                  {chapter.status}
                </p>
                {chapter.skippedBelowStart ? (
                  <p className="mt-1 text-sm text-amber-400">Skipped ahead / open for practice</p>
                ) : null}
                {chapter.completed ? (
                  <p className="mt-1 text-sm text-emerald-400">
                    {chapter.testedOut ? "Completed by test-out" : "Chapter completed"}
                  </p>
                ) : null}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {chapter.lessons.map((lesson) => (
                  <Button
                    key={lesson.order}
                    variant="outline"
                    asChild={chapter.status !== "locked" && lesson.status !== "locked"}
                    disabled={chapter.status === "locked" || lesson.status === "locked"}
                    className="h-auto min-h-12 text-left whitespace-normal"
                  >
                    {chapter.status === "locked" || lesson.status === "locked" ? (
                      <span className="flex flex-col items-start">
                        <span>{lesson.title}</span>
                        <span className="text-xs">Locked</span>
                      </span>
                    ) : (
                      <Link
                        href={`/chapters/${encodeURIComponent(chapter.slug)}/${lesson.order}/play`}
                      >
                        <span className="flex flex-col items-start">
                          <span className="text-xs text-muted-foreground capitalize">
                            {lesson.role} · {lesson.status}
                          </span>
                          <span>{lesson.title}</span>
                          {lesson.bestScore !== null ? (
                            <span className="text-xs text-muted-foreground">
                              Best: {lesson.bestScore}
                            </span>
                          ) : null}
                        </span>
                      </Link>
                    )}
                  </Button>
                ))}
              </div>
            </Card>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No chapters yet.</p>
        )}
      </div>
    </div>
  )
}
