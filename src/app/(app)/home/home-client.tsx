"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Volume2Icon, VolumeXIcon } from "lucide-react"
import { useSyncExternalStore } from "react"
import { TextMorph } from "torph/react"
import { api, clearUserId } from "@/lib/api/client"
import { haptic, isSoundEnabled, setSoundEnabled, subscribeSound } from "@/lib/haptics"
import { useApi } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/error-card"

export default function HomeClient() {
  const { data, error, loading, reload } = useApi(api.home)
  const router = useRouter()
  const soundOn = useSyncExternalStore(subscribeSound, isSoundEnabled, () => false)
  return (
    <>
      <header>
        {loading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-5 w-56" />
          </div>
        ) : data ? (
          <>
            <h1 className="text-2xl font-semibold tracking-tight">Hi, {data.greetingName}</h1>
            <p className="text-sm text-muted-foreground">Ready to practice speaking?</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
            <p className="text-sm text-muted-foreground">Ready to practice speaking?</p>
          </>
        )}
      </header>

      <section className="mt-8">
        {!loading && !error && data && !data.placementDone ? (
          <Card className="mb-6 gap-4 rounded-2xl p-5 shadow-none">
            <div>
              <h2 className="text-base font-medium">Find your starting level</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                A 3 minute test so we can show the right lessons first.
              </p>
            </div>
            <Button asChild variant="indigo" className="w-full">
              <Link href="/placement">Take the test</Link>
            </Button>
          </Card>
        ) : null}
        <h2 className="text-lg font-medium">Continue</h2>
        <div className="mt-3">
          {loading ? (
            <Skeleton className="h-44 rounded-2xl" />
          ) : error ? (
            <ErrorCard error={error} onRetry={reload} />
          ) : data?.chapterPath.allCompleted ? (
            <Card className="gap-4 rounded-2xl p-5 shadow-none">
              <p className="text-sm text-muted-foreground">You&apos;ve finished all chapters.</p>
              <Button asChild variant="outline">
                <Link href="/chapters">Practice a chapter</Link>
              </Button>
            </Card>
          ) : data?.recommendedChapterLesson ? (
            <Card className="gap-4 rounded-2xl p-5 shadow-none">
              <div>
                <p className="text-xs text-muted-foreground">
                  {data.recommendedChapterLesson.chapterTitle}
                </p>
                <h3 className="mt-1 text-base font-medium">
                  {data.recommendedChapterLesson.lessonTitle}
                </h3>
                <p className="text-sm text-muted-foreground capitalize">
                  {data.recommendedChapterLesson.lessonRole}
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
                {data.chapterPath.completedChapters} of {data.chapterPath.totalChapters} chapters
                complete
              </p>
              <Button variant="indigo" asChild className="w-full">
                <Link
                  href={`/chapters/${encodeURIComponent(data.recommendedChapterLesson.chapterSlug)}/${data.recommendedChapterLesson.lessonOrder}/play`}
                >
                  Continue
                </Link>
              </Button>
            </Card>
          ) : null}
        </div>
        {data?.review.available ? (
          <Card className="mt-4 gap-3 rounded-2xl p-5 shadow-none">
            <h3 className="text-base font-medium">Review</h3>
            <p className="text-sm text-muted-foreground">{data.review.dueCount} items due</p>
            <Button variant="outline" asChild>
              <Link href="/review/play">Start review</Link>
            </Button>
          </Card>
        ) : null}
        <h2 className="mt-8 text-sm font-medium text-muted-foreground">Old lessons</h2>
        <div className="mt-3">
          {loading ? (
            <Skeleton className="h-44 rounded-2xl" />
          ) : error ? (
            <ErrorCard error={error} onRetry={reload} />
          ) : data?.allCompleted ? (
            <Card className="gap-4 rounded-2xl p-5 shadow-none">
              <p className="text-sm text-muted-foreground">
                You finished every lesson. Practise any lesson again from your path.
              </p>
              <Button asChild variant="outline">
                <Link href="/lessons">View your path</Link>
              </Button>
            </Card>
          ) : data?.recommendedLesson ? (
            <Card className="animate-in gap-4 rounded-2xl py-5 shadow-none duration-200 fade-in-0 slide-in-from-bottom-1">
              <CardContent className="flex flex-col gap-4 px-5">
                <div>
                  <h3 className="text-base font-medium">{data.recommendedLesson.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {data.recommendedLesson.level === "beginner" ||
                    data.recommendedLesson.level === "elementary"
                      ? data.recommendedLesson.canDo
                      : data.recommendedLesson.objective}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {data.pathProgress.completed} of {data.pathProgress.total} lessons
                </p>
                <Button variant="indigo" asChild className="w-full">
                  <Link href={`/lessons/${data.recommendedLesson.id}`}>Continue</Link>
                </Button>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </section>

      <Link
        href="/chapters"
        className="mt-5 inline-block text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        Chapters
      </Link>

      <Button
        variant="ghost"
        size="sm"
        aria-pressed={soundOn}
        onClick={() => {
          setSoundEnabled(!soundOn)
          if (!soundOn) haptic.select()
        }}
      >
        {soundOn ? <Volume2Icon /> : <VolumeXIcon />}
        <TextMorph>{soundOn ? "Sounds on" : "Sounds off"}</TextMorph>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="mt-10"
        onClick={() => {
          clearUserId()
          router.replace("/onboarding")
        }}
      >
        Start over
      </Button>
    </>
  )
}
