"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useSyncExternalStore, type FormEvent } from "react"
import { ErrorCard } from "@/components/error-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { useApi } from "@/hooks/use-api"
import { DEFAULT_HINDI_HINTS, setHindiHints, useHindiHints } from "@/hooks/use-hindi-hints"
import { api, clearUserId, describeError } from "@/lib/api/client"
import type { Goal, Level, UserProfile } from "@/lib/api/types"
import { isSoundEnabled, setSoundEnabled, subscribeSound } from "@/lib/haptics"
import { GOALS, LEVELS } from "@/lib/onboarding-options"
import { languageName, resolvedContentLanguage } from "@/lib/language-name"
import { cn } from "@/lib/utils"

const selectClass =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"

export default function ProfileClient() {
  const profile = useApi(api.me)
  const dev = useApi(api.devStatus)

  if (profile.error) return <ErrorCard error={profile.error} onRetry={profile.reload} />
  if (profile.loading || !profile.data) return <Skeleton className="h-52 rounded-xl" />

  return <ProfileDetails initial={profile.data} devEnabled={dev.data?.enabled ?? false} />
}

function ProfileDetails({ initial, devEnabled }: { initial: UserProfile; devEnabled: boolean }) {
  const router = useRouter()
  const [profile, setProfile] = useState(initial)
  const [name, setName] = useState(initial.name ?? "")
  const [goal, setGoal] = useState(initial.goal)
  const [dailyGoal, setDailyGoal] = useState(String(initial.dailyGoalMinutes))
  const [level, setLevel] = useState(initial.level)
  const [previousInitialLevel, setPreviousInitialLevel] = useState(initial.level)
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState("")
  const [error, setError] = useState("")
  const sound = useSyncExternalStore(subscribeSound, isSoundEnabled, () => false)
  const hindiHints = useHindiHints() ?? DEFAULT_HINDI_HINTS

  if (initial.level !== previousInitialLevel) {
    setPreviousInitialLevel(initial.level)
    setLevel(initial.level)
    setProfile((current) => ({ ...current, level: initial.level }))
  }

  async function run(action: () => Promise<string>) {
    setPending(true)
    setStatus("")
    setError("")
    try {
      setStatus(await action())
    } catch (error) {
      setError(describeError(error))
    } finally {
      setPending(false)
    }
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(async () => {
      const updated = await api.updateProfile({ name, goal, dailyGoalMinutes: Number(dailyGoal) })
      setProfile(updated)
      setName(updated.name ?? "")
      return "Profile saved."
    })
  }

  function saveLevel() {
    void run(async () => {
      const result = await api.setPlacementLevel(level, "manual")
      setProfile((current) => ({
        ...current,
        level: result.level,
        placement: {
          measured: result.level,
          selfReported: current.placement?.selfReported ?? null,
          source: "manual",
        },
      }))
      return "Level saved."
    })
  }

  return (
    <div className="space-y-7">
      <h1 className="text-lg font-semibold">Profile</h1>
      <SampleActivity name={profile.name} />

      <section aria-labelledby="settings-title" className="space-y-4 border-t border-border pt-5">
        <h2 id="settings-title" className="text-base font-medium">
          Settings
        </h2>
        <div className="space-y-3">
          <Toggle label="Sounds" checked={sound} onChange={setSoundEnabled} />
          <Toggle
            label={`${languageName(resolvedContentLanguage(profile.nativeLanguage))} hints by default`}
            checked={hindiHints}
            onChange={setHindiHints}
          />
        </div>

        <form onSubmit={saveProfile}>
          <fieldset disabled={pending} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Name</Label>
              <Input
                id="profile-name"
                value={name}
                maxLength={50}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-goal">Goal</Label>
              <select
                id="profile-goal"
                className={selectClass}
                value={goal}
                onChange={(event) => setGoal(event.target.value as Goal)}
              >
                {GOALS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="daily-goal">Daily goal (minutes)</Label>
              <Input
                id="daily-goal"
                type="number"
                required
                min={1}
                max={1440}
                step={1}
                value={dailyGoal}
                onChange={(event) => setDailyGoal(event.target.value)}
              />
            </div>
            <Button type="submit" variant="outline" disabled={pending}>
              Save profile
            </Button>
          </fieldset>
        </form>

        <div className="space-y-1.5">
          <Label htmlFor="profile-level">Level</Label>
          <div className="flex items-center gap-2">
            <select
              id="profile-level"
              aria-describedby="level-help"
              className={selectClass}
              value={level}
              disabled={pending}
              onChange={(event) => setLevel(event.target.value as Level)}
            >
              {LEVELS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="outline"
              disabled={pending || level === profile.level}
              onClick={saveLevel}
            >
              Save level
            </Button>
          </div>
          <p id="level-help" className="text-xs text-muted-foreground">
            Change level, then open Home to see the path change
          </p>
        </div>
      </section>

      {devEnabled ? (
        <section
          aria-labelledby="dev-tools-title"
          className="space-y-4 border-t border-border pt-5"
        >
          <h2 id="dev-tools-title" className="text-base font-medium">
            Developer tools
          </h2>
          <Toggle
            label="Unlock all lessons"
            checked={profile.settings.unlockAll}
            disabled={pending}
            onChange={(unlockAll) =>
              void run(async () => {
                setProfile(await api.updateProfile({ settings: { unlockAll } }))
                return unlockAll
                  ? "All lessons are open for practice."
                  : "Sequential unlocking restored."
              })
            }
          />
          <div>
            <p className="mb-2 text-sm">Set all item strengths</p>
            <div className="flex gap-2">
              {[0, 3, 5].map((strength) => (
                <Button
                  key={strength}
                  type="button"
                  variant="outline"
                  disabled={pending}
                  aria-label={`Set all item strengths to ${strength}`}
                  onClick={() =>
                    void run(async () => {
                      const result = await api.setStrengths(strength)
                      return `Set ${result.itemCount} item strengths to ${result.strength}.`
                    })
                  }
                >
                  {strength}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={() => {
                if (
                  !window.confirm(
                    "Reset this learner\u2019s chapter progress, review memory, attempts and conversations?",
                  )
                )
                  return
                void run(async () => {
                  await api.resetProgress()
                  return "Progress reset."
                })
              }}
            >
              Reset progress
            </Button>
            <Button asChild variant="outline">
              <Link href="/placement">Take placement test again</Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => {
                clearUserId()
                router.replace("/onboarding")
              }}
            >
              Start over
            </Button>
          </div>
        </section>
      ) : null}

      <p role="status" className="text-sm text-muted-foreground">
        {pending ? "Working\u2026" : status}
      </p>
      {error ? (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function Toggle({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 text-sm">
      {label}
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span
        aria-hidden
        className="h-5 w-9 rounded-full bg-muted p-0.5 peer-checked:bg-violet-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet-400 peer-disabled:opacity-50 after:block after:size-4 after:rounded-full after:bg-white after:content-[''] peer-checked:after:translate-x-4"
      />
    </label>
  )
}

const SAMPLE_STATS = [
  { label: "Day streak", value: 4 },
  { label: "Minutes", value: 126 },
  { label: "Lessons", value: 12 },
]
const ACTIVITY_COLORS = ["bg-muted", "bg-violet-950", "bg-violet-800", "bg-violet-500"]
const SAMPLE_ACTIVITY = Array.from(
  { length: 84 },
  (_, index) => [0, 1, 0, 2, 0, 0, 1, 3, 0, 2, 1, 0, 3][(index * 7 + Math.floor(index / 7)) % 13],
)

function SampleActivity({ name }: { name: string | null }) {
  const initials =
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => Array.from(word)[0])
      .join("")
      .toUpperCase() || "L"
  return (
    <section className="space-y-4" aria-label="Profile and sample activity">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-12 place-items-center rounded-full bg-violet-950 text-sm font-semibold text-violet-200"
        >
          {initials}
        </span>
        <div>
          <p className="font-medium">{name || "Learner"}</p>
          <p className="text-xs text-muted-foreground">
            Sample join date &middot; <time dateTime="2026-09-21">21 September 2026</time>
          </p>
        </div>
      </div>
      <p className="text-xs font-medium text-muted-foreground">Sample data</p>
      <dl className="grid grid-cols-3 gap-2">
        {SAMPLE_STATS.map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-border p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <figure className="rounded-xl border border-border p-3">
        <figcaption className="mb-3 text-sm">12-week activity</figcaption>
        <div
          role="img"
          aria-label="Sample activity heatmap for 12 weeks, with lighter squares for more practice"
          className="grid grid-flow-col grid-cols-12 grid-rows-7 gap-1"
        >
          {SAMPLE_ACTIVITY.map((intensity, index) => (
            <span
              key={index}
              aria-hidden
              className={cn("aspect-square rounded-sm", ACTIVITY_COLORS[intensity])}
            />
          ))}
        </div>
      </figure>
    </section>
  )
}
