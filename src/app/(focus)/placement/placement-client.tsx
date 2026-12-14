"use client"

import type { ReactNode, RefObject } from "react"
import { useCallback, useEffect, useRef, useState } from "react"
import { CheckIcon, MicIcon, SquareIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import type {
  Level,
  PlacementAnswer,
  PlacementResponse,
  PlacementResultResponse,
} from "@/lib/api/types"
import { api, describeError, getNativeLanguage } from "@/lib/api/client"
import { haptic } from "@/lib/haptics"
import { notifyError } from "@/lib/notify"
import { sfx } from "@/lib/sfx"
import { isNonLatin } from "@/lib/text"
import { filterServedAnswers, nextPlacementItem } from "@/lib/placement-flow"
import { LEVEL_LABELS } from "@/lib/level-labels"
import { useApi } from "@/hooks/use-api"
import { useWavRecorder } from "@/hooks/use-wav-recorder"
import { MicLevelMeter } from "@/components/mic-level-meter"
import { ErrorCard } from "@/components/error-card"
import { FlowShell } from "@/components/flow-shell"
import { ReadAloud } from "@/components/placement/read-aloud"
import { SkipPlacementDialog } from "@/components/placement/skip-dialog"
import { ListenPickExercise } from "@/components/exercises/listen-pick-exercise"
import { McqExercise } from "@/components/exercises/mcq-exercise"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { PillSelect } from "@/components/pill-select"

type Phase = "intro" | "question" | "free" | "result"
type Answer = PlacementAnswer

const levelDescriptions: Record<Level, string> = {
  beginner: "We will start with simple everyday sentences and build your confidence step by step.",
  elementary: "You know the basics. We will work on everyday conversations and common mistakes.",
  intermediate:
    "You can already talk about many things. We will focus on clarity, work conversations and sounding natural.",
  advanced:
    "Your English is strong. We will polish clarity, longer stories and tough conversations.",
}

const levelOptions = (Object.keys(LEVEL_LABELS) as Level[]).map((value) => ({
  value,
  label: LEVEL_LABELS[value],
}))

function SkipButton({
  buttonRef,
  onClick,
}: {
  buttonRef: RefObject<HTMLButtonElement | null>
  onClick: () => void
}) {
  return (
    <Button
      ref={buttonRef}
      type="button"
      variant="ghost"
      size="sm"
      className="-mr-2.5 text-muted-foreground hover:text-foreground"
      onClick={onClick}
    >
      Skip
    </Button>
  )
}

export default function PlacementClient() {
  const load = useCallback(() => api.placement(getNativeLanguage() ?? undefined), [])
  const { data, error, loading, reload } = useApi(load)
  const [phase, setPhase] = useState<Phase>("intro")
  const [answers, setAnswers] = useState<Answer[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [result, setResult] = useState<PlacementResultResponse | null>(null)
  const [freeSample, setFreeSample] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [freeSeconds, setFreeSeconds] = useState(0)
  const [skipOpen, setSkipOpen] = useState(false)
  const skipButtonRef = useRef<HTMLButtonElement | null>(null)
  const router = useRouter()

  useEffect(() => {
    if (phase === "result") {
      haptic.success()
      sfx.play("complete")
    }
  }, [phase])

  function confirmSkip() {
    setSkipOpen(false)
    setAnswers([])
    setSelected(null)
    setFreeSample(null)
    setFreeSeconds(0)
    router.push("/home")
  }

  if (loading) {
    return (
      <FlowShell
        top={<div className="min-h-9 w-full" />}
        bottom={<Skeleton className="h-[52px] w-full rounded-full" />}
      >
        <div className="flex w-full flex-col gap-5">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
        </div>
      </FlowShell>
    )
  }

  if (error) {
    return (
      <FlowShell top={<div className="min-h-9 w-full" />}>
        <div className="my-auto w-full">
          <ErrorCard error={error} onRetry={reload} />
        </div>
      </FlowShell>
    )
  }

  if (!data) return null

  const skipButton = <SkipButton buttonRef={skipButtonRef} onClick={() => setSkipOpen(true)} />

  let screen: ReactNode = null

  if (phase === "intro") {
    screen = (
      <FlowShell
        top={<div className="flex min-h-9 w-full items-center justify-end">{skipButton}</div>}
        bottom={
          <Button
            variant="indigo"
            className="h-[52px] w-full text-base"
            onClick={() => setPhase(data.items.length > 0 ? "question" : "free")}
          >
            Start
          </Button>
        }
      >
        <div className="mt-6 flex w-full flex-col gap-3">
          <h1 className="w-full text-2xl/snug font-semibold tracking-tight">
            Let&apos;s find your starting point
          </h1>
          <p className="w-full text-[15px]/6 text-muted-foreground">
            About 3 minutes. Answer what you can. This only decides which lessons we show you first.
          </p>
          <p className="w-full text-[15px]/6 text-muted-foreground" lang="hi">
            यह सिर्फ़ तय करता है कि आपको पहले कौन से पाठ दिखें।
          </p>
        </div>
      </FlowShell>
    )
  } else if (phase === "question") {
    screen = (
      <QuestionPhase
        data={data}
        answers={answers}
        selected={selected}
        skipOpen={skipOpen}
        skipButton={skipButton}
        onSelected={setSelected}
        onNext={(answer) => {
          const nextAnswers = [...answers, answer]
          setAnswers(nextAnswers)
          setSelected(null)
          if (!nextPlacementItem(data.items, nextAnswers)) setPhase("free")
        }}
      />
    )
  } else if (phase === "free") {
    const servedAnswers = filterServedAnswers(data.items, answers)
    screen = (
      <FreePhase
        data={data}
        sample={freeSample}
        seconds={freeSeconds}
        skipOpen={skipOpen}
        skipButton={skipButton}
        onSample={setFreeSample}
        onSeconds={setFreeSeconds}
        onFinish={async () => {
          setSubmitting(true)
          try {
            const response = await api.submitPlacement({
              answers: servedAnswers,
              ...(freeSample ? { sample: freeSample } : {}),
            })
            setResult(response)
            setPhase("result")
          } catch (submissionError) {
            notifyError(describeError(submissionError))
          } finally {
            setSubmitting(false)
          }
        }}
        onSkipStep={async () => {
          setSubmitting(true)
          try {
            const response = await api.submitPlacement({ answers: servedAnswers })
            setResult(response)
            setPhase("result")
          } catch (submissionError) {
            notifyError(describeError(submissionError))
          } finally {
            setSubmitting(false)
          }
        }}
        submitting={submitting}
      />
    )
  } else if (result) {
    screen = <ResultPhase result={result} />
  }

  return (
    <>
      {screen}
      <SkipPlacementDialog
        open={skipOpen}
        onOpenChange={setSkipOpen}
        onConfirmSkip={confirmSkip}
        returnFocusRef={skipButtonRef}
      />
    </>
  )
}

function QuestionPhase({
  data,
  answers,
  selected,
  skipOpen,
  skipButton,
  onSelected,
  onNext,
}: {
  data: PlacementResponse
  answers: Answer[]
  selected: string | null
  skipOpen: boolean
  skipButton: ReactNode
  onSelected: (value: string | null) => void
  onNext: (answer: Answer) => void
}) {
  const step = nextPlacementItem(data.items, answers)
  if (!step) return null

  const { item, index } = step
  const total = data.total || step.total
  const questionNumber = Math.min(index + 1, total)
  const progressValue = total > 0 ? (questionNumber / total) * 100 : 0

  const choiceSelected = (value: string) => {
    haptic.select()
    onSelected(value)
  }

  return (
    <FlowShell
      top={
        <div className="flex w-full flex-col gap-3">
          <Progress value={progressValue} aria-label="Placement progress" className="w-full" />
          <div className="flex min-h-9 w-full items-center justify-between gap-3">
            <p className="text-xs font-medium text-muted-foreground">
              Question {questionNumber} of {total}
            </p>
            {skipButton}
          </div>
        </div>
      }
      bottom={
        item.kind === "read_aloud" ? (
          <Button
            type="button"
            variant="ghost"
            className="h-[52px] w-full text-base"
            onClick={() => onNext({ itemId: item.id, passed: false, skipped: true })}
          >
            Skip this one
          </Button>
        ) : (
          <Button
            type="button"
            variant="indigo"
            className="h-[52px] w-full text-base"
            disabled={selected === null}
            onClick={() => onNext({ itemId: item.id, passed: selected === item.correct })}
          >
            Next
          </Button>
        )
      }
    >
      <div className="flex w-full flex-col gap-6">
        {item.kind === "mcq" ? (
          <>
            <p className="w-full text-sm text-muted-foreground">{data.instructions.mcq}</p>
            <McqExercise
              key={item.id}
              variant="placement"
              lang={data.lang}
              disabled={skipOpen}
              exercise={{
                id: item.id,
                type: "mcq",
                prompt: item.prompt,
                promptHi: item.tier !== 4 ? item.native : undefined,
                options: item.options,
                correct: item.correct,
                explanation: "",
              }}
              value={selected}
              onChange={choiceSelected}
            />
          </>
        ) : item.kind === "listen_pick" ? (
          <ListenPickExercise
            key={item.id}
            variant="placement"
            paused={skipOpen}
            disabled={skipOpen}
            exercise={{
              id: item.id,
              type: "listen_pick",
              prompt: data.instructions.listen_pick,
              text: item.text,
              options: item.options,
              correct: item.correct,
              explanation: "",
            }}
            value={selected}
            onChange={choiceSelected}
          />
        ) : (
          <>
            <p className="w-full text-sm text-muted-foreground">{data.instructions.read_aloud}</p>
            <ReadAloud
              key={item.id}
              item={item}
              lang={data.lang}
              paused={skipOpen}
              onResult={(result) => onNext({ itemId: item.id, ...result })}
            />
          </>
        )}
      </div>
    </FlowShell>
  )
}

function FreePhase({
  data,
  sample,
  seconds,
  skipOpen,
  skipButton,
  onSample,
  onSeconds,
  onFinish,
  onSkipStep,
  submitting,
}: {
  data: PlacementResponse
  sample: string | null
  seconds: number
  skipOpen: boolean
  skipButton: ReactNode
  onSample: (sample: string | null) => void
  onSeconds: (seconds: number) => void
  onFinish: () => void
  onSkipStep: () => void
  submitting: boolean
}) {
  const startedAt = useRef<number | null>(null)
  const [transcribing, setTranscribing] = useState(false)
  const recorder = useWavRecorder({
    onRecorded: async (wav) => {
      setTranscribing(true)
      try {
        const result = await api.stt(wav, { language: "en-IN" })
        if (isNonLatin(result.text)) {
          notifyError("We couldn't read that as English. Try again, a little slower.")
          return
        }
        onSample(result.text.trim())
      } catch (error) {
        notifyError(describeError(error))
      } finally {
        setTranscribing(false)
      }
    },
    onError: notifyError,
  })

  const { status, start, stop, cancel } = recorder

  useEffect(() => {
    if (skipOpen) cancel()
  }, [skipOpen, cancel])

  useEffect(() => {
    if (status !== "recording") return
    startedAt.current = Date.now()
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - (startedAt.current ?? Date.now())) / 1000)
      onSeconds(Math.min(elapsed, data.free.maxSeconds))
      if (elapsed >= data.free.maxSeconds) stop()
    }, 250)
    return () => window.clearInterval(timer)
  }, [data.free.maxSeconds, onSeconds, status, stop])

  function toggleRecording() {
    if (status === "recording") {
      haptic.nudge()
      stop()
      return
    }
    onSample(null)
    onSeconds(0)
    haptic.nudge()
    void start()
  }

  const recording = status === "recording"
  const freeNative = data.instructions.free.native

  return (
    <FlowShell
      top={
        <div className="flex w-full flex-col gap-3">
          <Progress value={100} aria-label="Placement progress" className="w-full" />
          <div className="flex min-h-9 w-full items-center justify-between gap-3">
            <p className="text-xs font-medium text-muted-foreground">Optional speaking sample</p>
            {skipButton}
          </div>
        </div>
      }
      bottom={
        <>
          <Button
            type="button"
            variant="indigo"
            className="h-[52px] w-full text-base"
            disabled={!sample || submitting || recording || status === "preparing" || transcribing}
            loading={submitting}
            onClick={onFinish}
          >
            Finish
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-11 w-full"
            disabled={submitting}
            onClick={onSkipStep}
          >
            Skip this step
          </Button>
        </>
      }
    >
      <div className="flex w-full flex-col gap-3">
        <h1 className="w-full text-2xl/snug font-semibold tracking-tight">One last thing</h1>
        <p className="w-full text-[15px]/6 text-muted-foreground">{data.instructions.free.en}</p>
        {freeNative ? (
          <p className="w-full text-[15px]/6 text-muted-foreground" lang={data.lang}>
            {freeNative}
          </p>
        ) : null}
      </div>
      <div className="my-auto flex w-full flex-col items-center gap-4 py-8">
        <Button
          type="button"
          variant={recording ? "indigo" : "outline"}
          size="icon-lg"
          aria-label={recording ? "Stop recording" : "Record a sample"}
          loading={status === "encoding" || transcribing}
          disabled={status === "preparing"}
          onClick={toggleRecording}
        >
          {recording ? <SquareIcon /> : <MicIcon />}
        </Button>
        {status === "preparing" ? (
          <span className="text-sm text-muted-foreground">Getting ready...</span>
        ) : null}
        {recording ? <MicLevelMeter level={recorder.level} /> : null}
        <span className="font-mono text-sm text-muted-foreground">{seconds}s</span>
        {sample ? (
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckIcon />
            Recorded
          </span>
        ) : null}
      </div>
    </FlowShell>
  )
}

function ResultPhase({ result }: { result: PlacementResultResponse }) {
  const router = useRouter()
  const [level, setLevel] = useState(result.level)
  const [changing, setChanging] = useState(false)
  const speakingTotal = result.speaking.total
  const understandingTotal = result.understanding.total
  const showsUnderstandingStrength =
    speakingTotal > 0 &&
    understandingTotal > 0 &&
    result.speaking.passed / speakingTotal + 0.34 < result.understanding.passed / understandingTotal

  async function changeLevel(next: Level) {
    const previous = level
    setLevel(next)
    setChanging(true)
    try {
      await api.setPlacementLevel(next, "manual")
    } catch (error) {
      setLevel(previous)
      notifyError(describeError(error))
    } finally {
      setChanging(false)
    }
  }

  return (
    <FlowShell
      top={<div className="min-h-9 w-full" />}
      bottom={
        <Button
          type="button"
          variant="indigo"
          className="h-[52px] w-full text-base"
          disabled={changing}
          onClick={() => router.push("/home")}
        >
          Start learning
        </Button>
      }
    >
      <div className="flex w-full flex-col gap-4">
        <p className="w-full text-sm text-muted-foreground">Your starting point</p>
        <h1 className="w-full text-3xl font-semibold tracking-tight">{LEVEL_LABELS[level]}</h1>
        <p className="w-full text-[15px]/6 text-muted-foreground">{levelDescriptions[level]}</p>
        {showsUnderstandingStrength ? (
          <p className="w-full text-[15px]/6 text-muted-foreground">
            You understand more than you speak. We will give extra practice to speaking.
          </p>
        ) : result.speaking.skipped > 0 ? (
          <p className="w-full text-[15px]/6 text-muted-foreground">
            You skipped some speaking questions, so this level may be lower than your real level.
            You can change it below.
          </p>
        ) : null}
      </div>
      <div className="mt-8 flex w-full flex-col gap-3">
        <p className="w-full text-sm font-medium">Change level</p>
        <PillSelect
          label="Starting level"
          options={levelOptions}
          value={level}
          onChange={changeLevel}
        />
        <p className="w-full text-xs text-muted-foreground">
          Pick a lower level if this felt too hard, or a higher one if it felt too easy.
        </p>
      </div>
    </FlowShell>
  )
}
