"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeftIcon } from "lucide-react"
import { TextMorph } from "torph/react"
import { FlowShell } from "@/components/flow-shell"
import { OptionList } from "@/components/option-list"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { describeError, api } from "@/lib/api/client"
import { haptic } from "@/lib/haptics"
import { notifyError } from "@/lib/notify"
import type { Goal, Language, Level } from "@/lib/api/types"
import { GOALS, LANGUAGES, LEVELS } from "@/lib/onboarding-options"

const STEP_COUNT = 4

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [language, setLanguage] = useState<Language | null>(null)
  const [goal, setGoal] = useState<Goal | null>(null)
  const [level, setLevel] = useState<Level | null>(null)
  const [name, setName] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const isLast = step === STEP_COUNT - 1
  const canContinue =
    step === 0 ? language !== null : step === 1 ? goal !== null : step === 2 ? level !== null : true

  async function next() {
    if (!isLast) {
      setStep((current) => current + 1)
      return
    }
    if (!language || !goal || !level) return

    setSubmitting(true)
    try {
      await api.onboard({ nativeLanguage: language, goal, level, name: name.trim() || undefined })
      haptic.success()
      router.replace("/placement")
    } catch (error) {
      notifyError(describeError(error))
      setSubmitting(false)
    }
  }

  return (
    <FlowShell
      onSubmit={(event) => {
        event.preventDefault()
        void next()
      }}
      top={
        <div className="flex w-full flex-col gap-3">
          <div className="flex w-full gap-1.5" aria-label={`Step ${step + 1} of ${STEP_COUNT}`}>
            {Array.from({ length: STEP_COUNT }, (_, index) => (
              <span
                key={index}
                className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
                  index <= step ? "bg-primary" : "bg-muted"
                }`}
              />
            ))}
          </div>
          <div className="flex min-h-9 w-full items-center">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className={step === 0 ? "invisible -ml-2.5" : "-ml-2.5"}
              onClick={() => setStep((current) => current - 1)}
            >
              <ChevronLeftIcon />
              Back
            </Button>
          </div>
        </div>
      }
      bottom={
        <Button
          type="submit"
          variant="indigo"
          className="h-[52px] w-full text-base"
          loading={submitting}
          disabled={!canContinue || submitting}
        >
          <TextMorph>{isLast ? "Start learning" : "Continue"}</TextMorph>
        </Button>
      }
    >
      <div
        key={step}
        className="flex w-full animate-in flex-col gap-6 duration-200 fade-in-0 slide-in-from-bottom-1"
      >
        <div className="w-full">
          <h1 className="w-full text-2xl/snug font-semibold tracking-tight">
            {step === 0
              ? "What's your first language?"
              : step === 1
                ? "What do you want English for?"
                : step === 2
                  ? "How would you describe your English?"
                  : "What should we call you?"}
          </h1>
          <p className="mt-1.5 w-full text-[15px]/6 text-muted-foreground">
            {step === 0
              ? "We'll use it for hints while you learn."
              : step === 1
                ? "Pick the one that matters most."
                : step === 2
                  ? "Be honest, it helps us pick the right lessons."
                  : "Optional."}
          </p>
        </div>

        {step === 0 ? (
          <OptionList
            label="First language"
            options={LANGUAGES}
            value={language}
            onChange={setLanguage}
            columns={2}
          />
        ) : null}
        {step === 1 ? (
          <OptionList label="English goal" options={GOALS} value={goal} onChange={setGoal} />
        ) : null}
        {step === 2 ? (
          <OptionList label="English level" options={LEVELS} value={level} onChange={setLevel} />
        ) : null}
        {step === 3 ? (
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={50}
            placeholder="Your name"
            aria-label="Your name"
            className="h-14 w-full rounded-2xl px-4 text-base"
          />
        ) : null}
      </div>
    </FlowShell>
  )
}
