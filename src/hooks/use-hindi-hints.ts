"use client"

import { useSyncExternalStore } from "react"

const KEY = "zubaan:hindi-hints"
const EVENT = "zubaan:hindi-hints-changed"
export const DEFAULT_HINDI_HINTS = true
let sessionPreference: boolean | null = null

function readPreference(): boolean | null {
  if (sessionPreference !== null) return sessionPreference
  try {
    const stored = window.localStorage.getItem(KEY)
    return stored === null ? null : stored === "on"
  } catch {
    return sessionPreference
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) sessionPreference = null
    onChange()
  }
  window.addEventListener("storage", onStorage)
  window.addEventListener(EVENT, onChange)
  return () => {
    window.removeEventListener("storage", onStorage)
    window.removeEventListener(EVENT, onChange)
  }
}

export function useHindiHints() {
  return useSyncExternalStore(subscribe, readPreference, () => null)
}

export function setHindiHints(enabled: boolean) {
  try {
    window.localStorage.setItem(KEY, enabled ? "on" : "off")
    sessionPreference = null
  } catch {
    sessionPreference = enabled
  }
  window.dispatchEvent(new Event(EVENT))
}
