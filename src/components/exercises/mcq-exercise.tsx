"use client"

import { useEffect, useState } from "react"
import type { McqExercise } from "@/lib/api/types"
import { shuffle } from "@/lib/lesson-player"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

interface McqExerciseProps {
  exercise: McqExercise
  value: string | null
  onChange: (value: string) => void
  disabled?: boolean
  checked?: boolean
  variant?: "lesson" | "placement"
  lang?: string
  showHindiHint?: boolean
}

export function McqExercise({
  exercise,
  value,
  onChange,
  disabled = false,
  checked = false,
  variant = "lesson",
  lang = "hi",
  showHindiHint = true,
}: McqExerciseProps) {
  const [options] = useState(() => shuffle(exercise.options))
  const isPlacement = variant === "placement"

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (disabled) return
      const index = Number(event.key) - 1
      const option = options[index]
      if (option) onChange(option)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [disabled, onChange, options])

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="w-full">
        <h2
          className={
            isPlacement
              ? "w-full text-2xl/snug font-semibold tracking-tight"
              : "text-xl font-semibold"
          }
        >
          {exercise.prompt}
        </h2>
        {showHindiHint && exercise.promptNative ? (
          <p
            className={
              isPlacement
                ? "mt-2 w-full text-[15px]/6 text-muted-foreground"
                : "mt-2 text-sm text-muted-foreground"
            }
            lang={lang}
          >
            {exercise.promptNative}
          </p>
        ) : null}
      </div>
      <div className="flex w-full flex-col gap-3">
        {options.map((option, index) => (
          <Button
            key={option}
            variant="outline"
            radius="xl"
            disabled={disabled}
            haptic={false}
            className={cn(
              isPlacement
                ? "h-auto min-h-14 w-full justify-start rounded-2xl px-4 py-3 text-left text-base whitespace-normal"
                : "h-auto justify-start p-4 text-left whitespace-normal",
              !checked && value === option && "border-indigo-400 bg-indigo-400/10",
              checked && option === exercise.correct && "border-emerald-400 bg-emerald-400/10",
              checked && value === option && option !== exercise.correct
                ? "border-rose-400 bg-rose-400/10"
                : null,
              checked && option !== value && option !== exercise.correct && "opacity-60",
            )}
            onClick={() => onChange(option)}
          >
            <span className="mr-3 text-xs text-muted-foreground">{index + 1}</span>
            {option}
          </Button>
        ))}
      </div>
    </div>
  )
}
