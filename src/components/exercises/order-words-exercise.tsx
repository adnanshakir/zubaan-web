"use client"

import { useState } from "react"
import type { OrderWordsExercise } from "@/lib/api/types"
import { buildTiles, normalizeWord, shuffle } from "@/lib/lesson-player"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

interface OrderWordsExerciseProps {
  exercise: OrderWordsExercise
  value: string[]
  onChange: (value: string[]) => void
  disabled?: boolean
  checked?: boolean
  lang?: string
  showHindiHint?: boolean
}

export function OrderWordsExercise({
  exercise,
  value,
  onChange,
  disabled = false,
  checked = false,
  lang = "hi",
}: OrderWordsExerciseProps) {
  const [tiles] = useState(() => shuffle(buildTiles(exercise.answer, exercise.extraWords)))
  const [selected, setSelected] = useState<number[]>([])

  function choose(index: number) {
    if (disabled || selected.includes(index)) return
    const next = [...selected, index]
    setSelected(next)
    onChange(next.map((tileIndex) => tiles[tileIndex].label))
  }

  function remove(index: number) {
    if (disabled) return
    const next = selected.filter((tileIndex) => tileIndex !== index)
    setSelected(next)
    onChange(next.map((tileIndex) => tiles[tileIndex].label))
  }

  const selectedWords =
    value.length === selected.length ? value : selected.map((tileIndex) => tiles[tileIndex].label)
  const expectedWords = exercise.answer.split(" ").map(normalizeWord)
  const normalizedSelectedWords = selectedWords.map(normalizeWord)
  const allCorrect =
    normalizedSelectedWords.length === expectedWords.length &&
    normalizedSelectedWords.every((word, index) => word === expectedWords[index])

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground" lang={lang}>
        {exercise.promptNative}
      </p>
      <div
        className={cn(
          "flex min-h-14 flex-wrap items-center gap-2 border-b pb-3",
          !checked && "border-border",
          checked && allCorrect && "border-emerald-400",
          checked && !allCorrect && "border-rose-400",
        )}
      >
        {selected.map((tileIndex, answerIndex) => (
          <Button
            key={tileIndex}
            variant="outline"
            radius="full"
            disabled={disabled}
            haptic={false}
            className={cn(
              !checked && "border-indigo-400 bg-indigo-400/10",
              checked &&
                (normalizedSelectedWords[answerIndex] === expectedWords[answerIndex]
                  ? "border-emerald-400 bg-emerald-400/10"
                  : "border-rose-400 bg-rose-400/10"),
            )}
            onClick={() => remove(tileIndex)}
          >
            {selectedWords[answerIndex]}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {tiles.map((tile, index) => (
          <Button
            key={tile.id}
            variant="outline"
            radius="full"
            disabled={disabled || selected.includes(index)}
            haptic={false}
            className={cn(selected.includes(index) && "opacity-40")}
            onClick={() => choose(index)}
          >
            {tile.label}
          </Button>
        ))}
      </div>
    </div>
  )
}
