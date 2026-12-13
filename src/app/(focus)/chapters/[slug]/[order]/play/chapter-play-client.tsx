"use client"

import Link from "next/link"
import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { api, ApiError, describeError } from "@/lib/api/client"
import { useApi } from "@/hooks/use-api"
import { ChapterPlayer } from "@/app/(focus)/lessons/[id]/play/play-client"
import { ErrorCard } from "@/components/error-card"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export default function ChapterPlayClient({ slug, order }: { slug: string; order: string }) {
  const load = useCallback(() => {
    const lessonOrder = Number(order)
    if (!Number.isSafeInteger(lessonOrder) || lessonOrder < 1) {
      return Promise.reject(new ApiError(400, "Invalid chapter lesson order"))
    }
    return api.chapterLesson(slug, lessonOrder)
  }, [slug, order])
  const { data, error, loading, reload } = useApi(load)

  if (loading) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-[var(--flow-width)] flex-col gap-5 px-5 py-6">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    )
  }
  if (error) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-[var(--flow-width)] items-center px-5">
        <ErrorCard error={error} onRetry={reload} />
      </div>
    )
  }
  if (!data) return null
  if ("lessonId" in data) return <ChallengeStart lessonId={data.lessonId} title={data.meta.title} />
  return <ChapterPlayer lesson={data} onReplay={reload} />
}

function ChallengeStart({ lessonId, title }: { lessonId: string; title: string }) {
  const router = useRouter()
  const [starting, setStarting] = useState(false)
  const [block, setBlock] = useState<string | null>(null)

  async function start() {
    setStarting(true)
    setBlock(null)
    try {
      const lesson = await api.lesson(lessonId)
      if (lesson.progress.status === "locked") {
        setBlock(
          lesson.progress.unlockAfter
            ? `Finish ${lesson.progress.unlockAfter.title} to unlock this lesson.`
            : "This lesson is locked.",
        )
        return
      }
      const result = await api.startConversation(lessonId)
      router.push(`/conversation/${result.conversationId}`)
    } catch (error) {
      setBlock(describeError(error))
    } finally {
      setStarting(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[var(--flow-width)] flex-col justify-center gap-5 px-5 py-8">
      <Card className="gap-5 rounded-2xl p-5 shadow-none">
        <div>
          <p className="text-xs text-muted-foreground">Challenge</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Start the conversation for this lesson.
          </p>
        </div>
        {block ? (
          <p role="alert" className="text-sm text-rose-400">
            {block}
          </p>
        ) : null}
        <Button variant="indigo" loading={starting} onClick={() => void start()}>
          Start challenge
        </Button>
        <Button variant="ghost" asChild>
          <Link href="/chapters">Back to chapters</Link>
        </Button>
      </Card>
    </main>
  )
}
