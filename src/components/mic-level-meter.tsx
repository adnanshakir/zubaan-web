export function MicLevelMeter({ level }: { level: number }) {
  return (
    <span
      aria-label="Microphone level"
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(level * 100)}
      className="inline-flex h-5 items-center gap-0.5"
    >
      {[0.18, 0.34, 0.5, 0.7, 0.9].map((threshold, index) => (
        <span
          key={threshold}
          aria-hidden
          className="w-1 rounded-full bg-indigo-400 transition-[height,opacity] duration-75 motion-reduce:transition-none"
          style={{ height: `${8 + index * 3}px`, opacity: level >= threshold ? 1 : 0.25 }}
        />
      ))}
    </span>
  )
}
