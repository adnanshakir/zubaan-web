const names: Record<string, string> = {
  hi: "Hindi",
  ta: "Tamil",
  te: "Telugu",
  mr: "Marathi",
  bn: "Bengali",
  kn: "Kannada",
  ml: "Malayalam",
  gu: "Gujarati",
  pa: "Punjabi",
  or: "Odia",
}

export function languageName(code: string): string {
  return names[code] ?? code
}

// Matches the backend content-language fallback until more bundles are published.
export function resolvedContentLanguage(code: string): string {
  const supported = ["hi"]
  return supported.includes(code) ? code : "hi"
}
