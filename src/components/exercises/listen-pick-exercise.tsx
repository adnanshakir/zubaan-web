"use client"

import { useEffect, useState } from "react"
import { PlayIcon, SquareIcon } from "lucide-react"
import type { ListenPickExercise } from "@/lib/api/types"
import { shuffle } from "@/lib/lesson-player"
import { usePhrasePlayer } from "@/hooks/use-phrase-player"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

interface ListenPickExerciseProps {
  exercise: ListenPickExercise
  native?: string
  value: string | null
  onChange: (value: string) => void
  disabled?: boolean
  checked?: boolean
  variant?: "lesson" | "placement"
  paused?: boolean
}

export function ListenPickExercise({
  exercise,
  native,
  value,
  onChange,
  disabled = false,
  checked = false,
  variant = "lesson",
  paused = false,
}: ListenPickExerciseProps) {
  const player = usePhrasePlayer()
  const [options] = useState(() => shuffle(exercise.options))
  const { play, stop } = player
  const playing = player.active?.id === exercise.id
  const isPlacement = variant === "placement"

  useEffect(() => {
    void play(exercise.id, exercise.text)
    return stop
  }, [exercise.id, exercise.text, play, stop])

  useEffect(() => {
    if (paused) stop()
  }, [paused, stop])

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
        {native ? (
          <p
            className={
              isPlacement
                ? "mt-2 w-full text-[15px]/6 text-muted-foreground"
                : "mt-2 text-sm text-muted-foreground"
            }
          >
            {native}
          </p>
        ) : null}
        <div className="mt-5 flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            aria-label={playing ? "Stop listening" : "Listen"}
            onClick={() => (playing ? player.stop() : void player.play(exercise.id, exercise.text))}
          >
            {playing ? <SquareIcon /> : <PlayIcon />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void player.play(exercise.id, exercise.text, 0.7)}
          >
            Slow
          </Button>
        </div>
      </div>
      <div className="flex w-full flex-col gap-3">
        {options.map((option) => (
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
            {option}
          </Button>
        ))}
      </div>
    </div>
  )
}
