import SummaryClient from "@/components/learning-summary"

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; order: string }>
  searchParams: Promise<{ attemptId?: string; conversationId?: string }>
}) {
  const { slug, order } = await params
  const { attemptId, conversationId } = await searchParams
  if (!attemptId && !conversationId) return null
  return <SummaryClient chapter={{ slug, order: Number(order), attemptId, conversationId }} />
}
