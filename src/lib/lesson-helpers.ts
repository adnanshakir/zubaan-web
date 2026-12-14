import type { ChallengeScript } from "@/lib/api/types"

export function sentenceById<T extends { id: string }>(
  lesson: { sentences: readonly T[] },
  id: string,
) {
  return lesson.sentences.find((sentence) => sentence.id === id)
}

export function turnSentence(lesson: ChallengeScript, turnIndex: number): string {
  const turn = lesson.chat.turns[turnIndex]
  return turn ? (sentenceById(lesson, turn.sentenceId)?.text ?? "") : ""
}
