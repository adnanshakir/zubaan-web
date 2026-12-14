import SummaryClient from "@/components/learning-summary"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ attemptId?: string }>
}) {
  const { attemptId } = await searchParams
  return attemptId ? <SummaryClient reviewAttemptId={attemptId} /> : null
}
