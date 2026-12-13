"use client"

import Link from "next/link"
import { useApi } from "@/hooks/use-api"
import { api, ApiError } from "@/lib/api/client"
import { ChapterPlayer } from "@/app/(focus)/lessons/[id]/play/play-client"
import { ErrorCard } from "@/components/error-card"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

export default function ReviewPlayClient() {
  const { data, error, loading, reload } = useApi(api.startReviewAttempt)
  if (loading)
    return (
      <div className="mx-auto max-w-md px-5 py-8">
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    )
  if (error instanceof ApiError && error.status === 409)
    return (
      <div className="mx-auto max-w-md px-5 py-8">
        <Card className="rounded-2xl p-5 shadow-none">
          <h1 className="text-xl font-semibold">Nothing to review yet</h1>
          <Button asChild variant="indigo">
            <Link href="/chapters">Back to chapters</Link>
          </Button>
        </Card>
      </div>
    )
  if (error)
    return (
      <div className="mx-auto max-w-md px-5 py-8">
        <ErrorCard error={error} onRetry={reload} />
      </div>
    )
  return data ? (
    <ChapterPlayer key={data.attemptId} lesson={data.lesson} attemptId={data.attemptId} review />
  ) : null
}
