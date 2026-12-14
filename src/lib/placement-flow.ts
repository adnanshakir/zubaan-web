import type { PlacementAnswer, PlacementItem } from "@/lib/api/types"

/**
 * Returns the next unanswered placement item in served plan order,
 * or null once all served items have been answered.
 */
export function nextPlacementItem(
  items: PlacementItem[],
  answers: PlacementAnswer[],
): { item: PlacementItem; index: number; total: number } | null {
  const answeredIds = new Set(answers.map((answer) => answer.itemId))
  const index = items.findIndex((item) => !answeredIds.has(item.id))
  if (index === -1) return null
  return { item: items[index], index, total: items.length }
}

/**
 * Keeps only answers whose itemId belongs to the served placement plan.
 * The backend rejects unknown or out-of-plan item IDs with HTTP 400.
 */
export function filterServedAnswers(
  items: PlacementItem[],
  answers: PlacementAnswer[],
): PlacementAnswer[] {
  const allowedIds = new Set(items.map((item) => item.id))
  return answers.filter((answer) => allowedIds.has(answer.itemId))
}
