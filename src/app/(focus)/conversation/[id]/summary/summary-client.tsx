"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CheckIcon, FlameIcon, PencilLineIcon, XIcon } from "lucide-react"
import { api, describeError } from "@/lib/api/client"
import type {
  ChapterExerciseLesson,
  ChapterProgressResponse,
  Exercise,
  RecommendedChapterLesson,
} from "@/lib/api/types"
import { summarize, lessonScore, type PhraseScore } from "@/lib/lesson-score"
import { scoreLabel } from "@/lib/summary-score"
import { haptic } from "@/lib/haptics"
import { sfx } from "@/lib/sfx"
import { notifyError } from "@/lib/notify"
import { useApi } from "@/hooks/use-api"
import { ColoredSentence } from "@/components/colored-sentence"
import { ErrorCard } from "@/components/error-card"
import { ScoreRing } from "@/components/score-ring"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

const CORRECTION_LABELS = {
  grammar: "Grammar",
  tense: "Tense",
  preposition: "Prepositions",
  word_choice: "Word choice",
  other: "Other",
} as const

export default function SummaryClient({
  id,
  chapter,
  reviewAttemptId,
}: {
  id?: string
  chapter?: { slug: string; order: number; attemptId?: string; conversationId?: string }
  reviewAttemptId?: string
}) {
  const router = useRouter()
  const load = useCallback(async () => {
    if (reviewAttemptId) {
      const attempt = await api.attempt(reviewAttemptId)
      if (attempt.source !== "review" || !attempt.chapterLesson)
        throw new Error("Review attempt not found")
      return { conversation: null, lesson: attempt.chapterLesson, attempt }
    }
    if (chapter) {
      if (chapter.conversationId) {
        const conversation = await api.conversation(chapter.conversationId)
        if (
          conversation.chapterSlug !== chapter.slug ||
          conversation.lessonOrder !== chapter.order ||
          !conversation.attemptId
        )
          throw new Error("Challenge conversation not found")
        const [lesson, attempt] = await Promise.all([
          api.lesson(conversation.lessonId),
          api.attempt(conversation.attemptId),
        ])
        if (
          attempt.chapterSlug !== chapter.slug ||
          attempt.lessonOrder !== chapter.order ||
          attempt.role !== "challenge" ||
          attempt.attemptId !== conversation.attemptId
        )
          throw new Error("Challenge attempt not found")
        return { conversation, lesson, attempt }
      }
      if (!chapter.attemptId) throw new Error("Chapter attempt not found")
      const attempt = await api.attempt(chapter.attemptId)
      if (
        attempt.chapterSlug !== chapter.slug ||
        attempt.lessonOrder !== chapter.order ||
        !attempt.chapterLesson
      )
        throw new Error("Chapter attempt not found")
      return { conversation: null, lesson: attempt.chapterLesson, attempt }
    }
    if (!id) throw new Error("Conversation not found")
    const conversation = await api.conversation(id)
    const [lesson, attempt] = await Promise.all([
      api.lesson(conversation.lessonId),
      conversation.attemptId ? api.attempt(conversation.attemptId) : Promise.resolve(null),
    ])
    return { conversation, lesson, attempt }
  }, [id, chapter, reviewAttemptId])
  const { data, error, loading, reload } = useApi(load)
  const [starting, setStarting] = useState(false)
  const [progressResult, setProgressResult] = useState<
    Awaited<ReturnType<typeof api.saveProgress>> | ChapterProgressResponse | null
  >(null)
  const [progressError, setProgressError] = useState(false)
  const [progressRetry, setProgressRetry] = useState(0)
  const [nextChapterLesson, setNextChapterLesson] = useState<RecommendedChapterLesson | null>(null)
  const progressSaved = useRef(false)

  useEffect(() => {
    if (!data || (data.conversation && data.conversation.status !== "completed")) return
    const summary = summarize(
      data.lesson,
      chapter?.conversationId ? null : data.attempt,
      data.conversation,
    )
    const score = lessonScore(summary.input)
    if (reviewAttemptId || (!chapter && !data.conversation?.attemptId) || progressSaved.current)
      return
    progressSaved.current = true
    setProgressError(false)
    void (
      chapter?.conversationId
        ? api.saveChallengeProgress(chapter.slug, chapter.order, chapter.conversationId)
        : chapter?.attemptId
          ? api.saveChapterProgress(chapter.slug, chapter.order, {
              attemptId: chapter.attemptId,
              score,
            })
          : api.saveProgress(data.conversation!.lessonId, { score, conversationId: id! })
    )
      .then((result) => {
        setProgressResult(result)
        if (chapter)
          void api
            .home()
            .then((home) => setNextChapterLesson(home.recommendedChapterLesson))
            .catch(() => {})
        if (result.newlyPassed) {
          sfx.play("unlock")
          haptic.success()
        }
      })
      .catch(() => {
        progressSaved.current = false
        setProgressError(true)
      })
  }, [data, id, chapter, progressRetry, reviewAttemptId])

  if (loading) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 py-8">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    )
  }
  if (error) {
    return (
      <div className="mx-auto max-w-md px-5 py-8">
        <ErrorCard error={error} onRetry={reload} />
      </div>
    )
  }
  if (!data) return null

  if (data.conversation?.status === "active") {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8">
        <Card className="flex flex-col gap-4 rounded-2xl p-5 shadow-none">
          <h1 className="text-lg font-medium">This conversation isn&apos;t finished yet.</h1>
          <Button asChild variant="indigo">
            <Link href={`/conversation/${data.conversation.conversationId}`}>
              Continue conversation
            </Link>
          </Button>
        </Card>
      </div>
    )
  }

  const summary = summarize(
    data.lesson,
    chapter?.conversationId ? null : data.attempt,
    data.conversation,
  )
  const serverScore =
    chapter?.conversationId && progressResult && "score" in progressResult
      ? progressResult.score
      : undefined
  const score = serverScore ?? lessonScore(summary.input)
  const lessonId = data.conversation?.lessonId ?? null
  const phraseCount = summary.perPhrase.filter((phrase) => phrase.outcome === "exact").length
  const chatCorrections = (data.conversation?.messages ?? []).flatMap((message) =>
    message.correction
      ? [{ original: message.text, ...message.correction, source: "chat" as const }]
      : [],
  )
  const exerciseCorrections =
    data.attempt?.mistakes.map((mistake) => ({
      original: mistake.original,
      corrected: mistake.corrected,
      explanation: mistake.explanation,
      type: mistake.mistakeType,
      source: "exercise" as const,
    })) ?? []
  const mistakes = [...exerciseCorrections, ...chatCorrections]
  const missedExercises =
    (chapter || reviewAttemptId) && data.attempt && "meta" in data.lesson
      ? data.attempt.results
          .filter((result) => ["wrong", "missed", "close", "skipped"].includes(result.result))
          .map((result) =>
            data.lesson.stages
              .flatMap((stage) => stage.exercises)
              .find((exercise) => exercise.id === result.exerciseId),
          )
          .filter((exercise): exercise is Exercise => exercise !== undefined)
          .map((exercise) => chapterExerciseLabel(exercise, data.lesson as ChapterExerciseLesson))
      : []
  const counts = mistakes.reduce<Record<string, number>>((result, mistake) => {
    result[mistake.type] = (result[mistake.type] ?? 0) + 1
    return result
  }, {})
  const mostCommon = mistakes.reduce<(typeof mistakes)[number] | null>(
    (best, mistake) => (!best || counts[mistake.type] > counts[best.type] ? mistake : best),
    null,
  )

  async function chatAgain() {
    if (!lessonId) return
    setStarting(true)
    try {
      const result = await api.startConversation(lessonId)
      router.push(`/conversation/${result.conversationId}`)
    } catch (requestError) {
      notifyError(describeError(requestError))
      setStarting(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8">
      <div className="flex animate-in flex-col items-center text-center duration-200 fade-in-0 slide-in-from-bottom-1">
        <span className="text-sm text-muted-foreground">
          {"title" in data.lesson ? data.lesson.title : data.lesson.meta.title}
        </span>
        <div className="mt-4">
          <ScoreRing score={score} label={scoreLabel(score)} />
        </div>
        {reviewAttemptId ? null : chapter ? (
          <ChapterProgressCard
            result={progressResult as ChapterProgressResponse | null}
            error={progressError}
            onRetry={() => setProgressRetry((current) => current + 1)}
            nextLesson={nextChapterLesson}
          />
        ) : (
          <ProgressCard
            result={progressResult as Awaited<ReturnType<typeof api.saveProgress>> | null}
            hasAttempt={data.conversation?.attemptId !== null}
            error={progressError}
            onRetry={() => setProgressRetry((current) => current + 1)}
          />
        )}
        {data.conversation ? (
          <p className="mt-3 text-sm text-muted-foreground">
            {phraseCount} of {summary.perPhrase.length} phrases said in the conversation
          </p>
        ) : null}
      </div>

      {!chapter?.conversationId ? (
        <div className="mt-8 grid grid-cols-3 gap-3">
          <Stat
            value={data.attempt ? `${summary.firstTryCorrect}/${summary.firstTryTotal}` : "-"}
            label="First try"
          />
          <Stat value={summary.skipped} label="Skipped" />
          <Stat
            value={
              data.attempt ? (
                <span className="flex items-center gap-1">
                  <FlameIcon className="size-4 text-amber-400" />
                  {data.attempt.bestStreak}
                </span>
              ) : (
                "-"
              )
            }
            label="Best streak"
          />
        </div>
      ) : null}

      {reviewAttemptId && data.attempt?.reviewItems?.length ? (
        <section className="mt-8">
          <h2 className="text-lg font-medium">Items reviewed</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {data.attempt.reviewItems.map((item) => (
              <li key={item.itemSlug}>
                {item.itemSlug}: {item.strengthBefore} → {item.strengthAfter}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="text-lg font-medium">How you did</h2>
        <Card className="mt-3 flex flex-col gap-4 rounded-2xl p-4 shadow-none">
          {(
            [
              ["Words", summary.input.words],
              ["Sentences", summary.input.sentences],
              ["Speaking", summary.input.speaking],
              ["Conversation", summary.input.chat],
            ] as const
          ).map(([label, component]) =>
            component && component.possible > 0 ? (
              <ScoreRow key={label} label={label} component={component} />
            ) : null,
          )}
          {!data.attempt ? (
            <p className="text-xs text-muted-foreground">
              You skipped the exercises, so this score is for the conversation only.
            </p>
          ) : null}
        </Card>
      </section>

      {data.conversation ? (
        <section className="mt-8">
          <h2 className="text-lg font-medium">Phrases</h2>
          <div className="mt-3 flex flex-col gap-3">
            {summary.perPhrase.map((phrase, index) => (
              <PhraseCard key={`${phrase.phrase}-${index}`} phrase={phrase} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="text-lg font-medium">Work on this</h2>
        {mistakes.length === 0 && missedExercises.length === 0 ? (
          <p className="mt-3 flex items-center gap-1 text-sm text-emerald-400">
            <CheckIcon className="size-4" />
            No mistakes. Nice work.
          </p>
        ) : (
          <>
            {mostCommon ? (
              <p className="mt-3 text-sm">
                Most mistakes: {CORRECTION_LABELS[mostCommon.type]} ({counts[mostCommon.type]})
              </p>
            ) : null}
            <div className="mt-3 flex flex-col gap-3">
              {mistakes.map((mistake, index) => (
                <div key={`${mistake.original}-${index}`} className="flex gap-2">
                  <PencilLineIcon className="mt-0.5 size-4 shrink-0 text-amber-400" />
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-sm break-words text-muted-foreground line-through">
                      {mistake.original}
                    </p>
                    <p className="text-sm font-medium break-words">{mistake.corrected}</p>
                    <p className="text-xs text-muted-foreground">{mistake.explanation}</p>
                  </div>
                </div>
              ))}
            </div>
            {missedExercises.length > 0 ? (
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                {missedExercises.map((label, index) => (
                  <li key={`${label}-${index}`}>{label}</li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </section>

      <div className="mt-auto flex flex-col gap-2 pt-8">
        <Button asChild variant="indigo" className="w-full">
          <Link
            href={
              reviewAttemptId
                ? "/review/play"
                : chapter
                  ? `/chapters/${encodeURIComponent(chapter.slug)}/${chapter.order}/play`
                  : `/lessons/${lessonId}/play`
            }
          >
            {reviewAttemptId ? "Review again" : "Practice again"}
          </Link>
        </Button>
        {data.conversation && !chapter ? (
          <Button
            variant="outline"
            className="w-full"
            loading={starting}
            onClick={() => void chatAgain()}
          >
            Chat again
          </Button>
        ) : null}
        <Button asChild variant="ghost" className="w-full">
          <Link href={chapter || reviewAttemptId ? "/chapters" : "/lessons"}>
            Back to {chapter || reviewAttemptId ? "chapters" : "lessons"}
          </Link>
        </Button>
      </div>
    </div>
  )
}

function chapterExerciseLabel(exercise: Exercise, lesson: ChapterExerciseLesson): string {
  switch (exercise.type) {
    case "mcq":
    case "listen_pick":
    case "match_pairs":
      return exercise.prompt
    case "gap":
    case "type_gap":
      return exercise.sentence
    case "order_words":
      return exercise.answer
    case "dictation":
      return exercise.text
    case "reply_speak":
      return exercise.ai
    case "speak":
      return (
        lesson.sentences.find((sentence) => sentence.id === exercise.sentenceId)?.text ??
        exercise.sentenceId
      )
  }
}

function ChapterProgressCard({
  result,
  error,
  onRetry,
  nextLesson,
}: {
  result: ChapterProgressResponse | null
  error: boolean
  onRetry: () => void
  nextLesson: RecommendedChapterLesson | null
}) {
  if (error)
    return (
      <Card className="mt-6 flex flex-col gap-3 rounded-2xl p-4 shadow-none">
        <p className="text-sm">Couldn&apos;t save your lesson progress.</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </Card>
    )
  if (!result) return null
  return (
    <Card className="mt-6 flex flex-col gap-3 rounded-2xl p-4 shadow-none">
      <p className="text-sm">
        {result.testedOut
          ? "Chapter completed (test-out)"
          : result.completed
            ? "Chapter completed"
            : result.passed
              ? "Lesson complete"
              : `Score ${result.passScore} or more to unlock the next lesson. Best so far: ${result.bestScore}.`}
      </p>
      {nextLesson ? (
        <Button asChild variant="indigo">
          <Link
            href={`/chapters/${encodeURIComponent(nextLesson.chapterSlug)}/${nextLesson.lessonOrder}/play`}
          >
            Next: {nextLesson.lessonTitle}
          </Link>
        </Button>
      ) : null}
    </Card>
  )
}

function ProgressCard({
  result,
  hasAttempt,
  error,
  onRetry,
}: {
  result: Awaited<ReturnType<typeof api.saveProgress>> | null
  hasAttempt: boolean
  error: boolean
  onRetry: () => void
}) {
  if (!hasAttempt) {
    return (
      <Card className="mt-6 rounded-2xl p-4 text-sm text-muted-foreground shadow-none">
        Finish the full lesson to unlock the next one.
      </Card>
    )
  }
  if (error) {
    return (
      <Card className="mt-6 flex flex-col gap-3 rounded-2xl p-4 shadow-none">
        <p className="text-sm text-muted-foreground">Couldn&apos;t save your lesson progress.</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </Card>
    )
  }
  if (!result) return null
  return (
    <Card className="mt-6 flex flex-col gap-3 rounded-2xl p-4 shadow-none">
      {result.passed ? (
        <>
          <p className="flex items-center gap-2 text-sm text-emerald-400">
            <CheckIcon className="size-4" />
            Lesson complete
          </p>
          {result.nextLessonId ? (
            <>
              <p className="text-sm text-muted-foreground">Next lesson unlocked</p>
              <Button asChild variant="indigo">
                <Link href={`/lessons/${result.nextLessonId}`}>Start next lesson</Link>
              </Button>
            </>
          ) : null}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Score {result.passScore} or more to unlock the next lesson. Best so far:{" "}
          {result.bestScore}. You can practise again.
        </p>
      )}
    </Card>
  )
}

function Stat({ value, label }: { value: number | string | ReactNode; label: string }) {
  return (
    <Card className="rounded-2xl p-4 shadow-none">
      <div className="flex flex-col">
        <span className="text-xl font-semibold">{value}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
    </Card>
  )
}

function ScoreRow({
  label,
  component,
}: {
  label: string
  component: { earned: number; possible: number }
}) {
  const earned = Number.isInteger(component.earned) ? component.earned : component.earned.toFixed(1)
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="text-muted-foreground">
          {earned} of {component.possible}
        </span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-muted">
        <div
          className="h-1.5 rounded-full bg-indigo-500"
          style={{ width: `${(component.earned / component.possible) * 100}%` }}
        />
      </div>
    </div>
  )
}

function PhraseCard({ phrase }: { phrase: PhraseScore }) {
  const status =
    phrase.outcome === "exact"
      ? { label: "Said", color: "text-emerald-400", icon: CheckIcon, wordStatus: "match" as const }
      : phrase.outcome === "close"
        ? {
            label: "Almost",
            color: "text-amber-400",
            icon: CheckIcon,
            wordStatus: "close" as const,
          }
        : { label: "Not said", color: "text-rose-400", icon: XIcon, wordStatus: "missed" as const }
  const Icon = status.icon
  return (
    <Card className="rounded-2xl p-4 shadow-none">
      <div className="flex items-center gap-2">
        <Icon className={`size-4 ${status.color}`} />
        <span className={`text-sm font-medium ${status.color}`}>{status.label}</span>
      </div>
      {phrase.text ? (
        <>
          <div className="mt-3">
            <ColoredSentence
              words={phrase.phrase
                .split(" ")
                .map((text) => ({ text, status: status.wordStatus, heard: null }))}
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">You said: &quot;{phrase.text}&quot;</p>
        </>
      ) : (
        <p className="mt-3 text-base text-rose-400">{phrase.phrase}</p>
      )}
    </Card>
  )
}
