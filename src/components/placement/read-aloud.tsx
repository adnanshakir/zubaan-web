"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { CheckIcon, MicIcon, SquareIcon } from "lucide-react"
import { api, describeError } from "@/lib/api/client"
import { haptic } from "@/lib/haptics"
import { notifyError } from "@/lib/notify"
import { isNonLatin } from "@/lib/text"
import { matchSpeech } from "@/lib/speech-match"
import { useWavRecorder } from "@/hooks/use-wav-recorder"
import { Button } from "@/components/ui/button"
import type { PlacementItem } from "@/lib/api/types"
import { MicLevelMeter } from "@/components/mic-level-meter"

type ReadAloudItem = Extract<PlacementItem, { kind: "read_aloud" }>

interface ReadAloudProps {
  item: ReadAloudItem
  lang?: string
  paused?: boolean
  onResult: (result: { passed: boolean; skipped?: boolean }) => void
}

export function ReadAloud({ item, lang = "hi", paused = false, onResult }: ReadAloudProps) {
  const [recorded, setRecorded] = useState(false)
  const [checking, setChecking] = useState(false)
  const [previousPaused, setPreviousPaused] = useState(paused)
  const mountedRef = useRef(true)
  const checkSessionRef = useRef(0)

  if (paused !== previousPaused) {
    setPreviousPaused(paused)
    if (paused) setChecking(false)
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  async function check(wav: Blob) {
    const checkSession = ++checkSessionRef.current
    const isCurrentCheck = () => mountedRef.current && checkSession === checkSessionRef.current
    setChecking(true)
    try {
      const result = await api.stt(wav, { language: "en-IN" })
      if (!isCurrentCheck()) return
      if (isNonLatin(result.text)) {
        notifyError("We couldn't read that as English. Try again, a little slower.")
        return
      }
      setRecorded(true)
      onResult({ passed: matchSpeech(item.text, result.text).verdict !== "missed" })
    } catch (error) {
      if (isCurrentCheck()) notifyError(describeError(error))
    } finally {
      if (isCurrentCheck()) setChecking(false)
    }
  }

  const recorder = useWavRecorder({
    onRecorded: (wav) => {
      void check(wav)
    },
    onError: notifyError,
  })

  const { cancel } = recorder
  useLayoutEffect(() => {
    if (paused) {
      checkSessionRef.current += 1
      cancel()
    }
  }, [paused, cancel])

  function toggleRecording() {
    if (recorder.status === "recording") {
      haptic.nudge()
      recorder.stop()
      return
    }
    setRecorded(false)
    haptic.nudge()
    void recorder.start()
  }

  const recording = recorder.status === "recording"
  const busy = recorder.status === "encoding" || checking
  const showNative = Boolean(item.native) && item.tier !== 4

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="w-full">
        <h2 className="w-full text-2xl/snug font-semibold tracking-tight">{item.text}</h2>
        {showNative ? (
          <p className="mt-2 w-full text-[15px]/6 text-muted-foreground" lang={lang}>
            {item.native}
          </p>
        ) : null}
      </div>
      <div className="flex w-full items-center gap-3">
        <Button
          variant={recording ? "indigo" : "outline"}
          size="icon-lg"
          aria-label={recording ? "Stop recording" : "Record this sentence"}
          loading={busy}
          disabled={recorder.status === "preparing"}
          onClick={toggleRecording}
        >
          {recording ? <SquareIcon /> : <MicIcon />}
        </Button>
        {recorder.status === "preparing" ? (
          <span className="text-sm text-muted-foreground">Getting ready...</span>
        ) : null}
        {recording ? <MicLevelMeter level={recorder.level} /> : null}
        {recorded ? (
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckIcon className="text-muted-foreground" />
            Recorded
          </span>
        ) : null}
      </div>
    </div>
  )
}
