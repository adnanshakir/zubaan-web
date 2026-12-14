"use client"

import type { ReactNode } from "react"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useUserId } from "@/hooks/use-user-id"

export function AuthGuard({ children }: { children: ReactNode }) {
  const userId = useUserId()
  const router = useRouter()

  useEffect(() => {
    if (userId === null) router.replace("/onboarding")
  }, [router, userId])

  if (userId === null) return <div className="min-h-dvh" />

  // Keep route segments in the server tree while the local session hydrates.
  return <div className={userId === undefined ? "hidden" : "contents"}>{children}</div>
}
