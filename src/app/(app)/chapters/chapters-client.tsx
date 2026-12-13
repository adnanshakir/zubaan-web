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

  return (
    <div className="mx-auto w-full max-w-[var(--flow-width)]">
      <PageHeader title="Chapters" description="Try the generated lessons." />
      <div className="mt-6 flex flex-col gap-4">
        {loading ? (
          <>
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </>
        ) : error ? (
          <ErrorCard error={error} onRetry={reload} />
        ) : chapters?.length ? (
          chapters.map((chapter) => (
            <Card key={chapter.slug} className="gap-4 rounded-2xl p-5 shadow-none">
              <div>
                <h2 className="text-lg font-medium">{chapter.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{chapter.canDo}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {chapter.lessons.map((lesson) => (
                  <Button
                    key={lesson.order}
                    variant="outline"
                    asChild
                    className="h-auto min-h-12 text-left whitespace-normal"
                  >
                    <Link
                      href={`/chapters/${encodeURIComponent(chapter.slug)}/${lesson.order}/play`}
                    >
                      <span className="flex flex-col items-start">
                        <span className="text-xs text-muted-foreground capitalize">
                          {lesson.role}
                        </span>
                        <span>{lesson.title}</span>
                      </span>
                    </Link>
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
