import SummaryClient from "@/app/(focus)/conversation/[id]/summary/summary-client"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ attemptId?: string }>
}) {
  const { attemptId } = await searchParams
  return attemptId ? <SummaryClient reviewAttemptId={attemptId} /> : null
}
