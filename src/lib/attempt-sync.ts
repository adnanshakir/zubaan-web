import type { AttemptResultRequest } from "@/lib/api/types"
import { api } from "@/lib/api/client"

export function createAttemptSync(attemptId: string | Promise<string>) {
  let tail: Promise<void> = Promise.resolve()
  const failedResults: { payload: AttemptResultRequest; error: unknown }[] = []

  async function send(payload: AttemptResultRequest): Promise<void> {
    try {
      await api.recordResult(await attemptId, payload)
    } catch (error: unknown) {
      failedResults.push({ payload, error })
      console.warn("Could not sync lesson attempt result", error)
    }
  }

  function record(payload: AttemptResultRequest): void {
    tail = tail.then(() => send(payload))
  }

  async function flush(): Promise<void> {
    const sync = tail.then(async () => {
      await attemptId
      const retrying = [...failedResults]
      for (const failed of retrying) {
        try {
          await api.recordResult(await attemptId, failed.payload)
          const index = failedResults.indexOf(failed)
          if (index >= 0) failedResults.splice(index, 1)
        } catch (error: unknown) {
          failed.error = error
          console.warn("Could not sync lesson attempt result", error)
        }
      }
      if (failedResults.length > 0) throw failedResults[0].error
    })
    tail = sync.then(
      () => undefined,
      () => undefined,
    )
    await sync
  }

  return {
    record,
    flush,
  }
}
