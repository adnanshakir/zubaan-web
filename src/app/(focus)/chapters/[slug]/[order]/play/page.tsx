import ChapterPlayClient from "./chapter-play-client"

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string; order: string }>
}) {
  const { slug, order } = await params
  return <ChapterPlayClient slug={slug} order={order} />
}
