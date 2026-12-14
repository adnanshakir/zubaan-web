"use client"

import { useSyncExternalStore } from "react"

const KEY = "zubaan:hindi-hints"
const EVENT = "zubaan:hindi-hints-changed"
let sessionPreference: boolean | null = null

function readPreference(): boolean | null {
  try {
    const stored = window.localStorage.getItem(KEY)
    return stored === null ? sessionPreference : stored === "on"
  } catch {
    return sessionPreference
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange)
  window.addEventListener(EVENT, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(EVENT, onChange)
  }
}

export function useHindiHints() {
  return useSyncExternalStore(subscribe, readPreference, () => null)
}

export function setHindiHints(enabled: boolean) {
  sessionPreference = enabled
  try {
    window.localStorage.setItem(KEY, enabled ? "on" : "off")
  } catch {
    // The preference remains available for this session.
  }
  window.dispatchEvent(new Event(EVENT))
}
