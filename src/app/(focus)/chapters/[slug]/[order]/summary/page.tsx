import SummaryClient from "@/app/(focus)/conversation/[id]/summary/summary-client"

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
