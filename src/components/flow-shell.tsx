import type { FormEventHandler, ReactNode } from "react"
import { cn } from "@/lib/utils"

interface FlowShellProps {
  top?: ReactNode
  bottom?: ReactNode
  children: ReactNode
  onSubmit?: FormEventHandler<HTMLFormElement>
  contentClassName?: string
}

const COLUMN_CLASS = "mx-auto w-full max-w-[var(--flow-width)] px-5"

/**
 * Shared full-height single-column layout for onboarding and placement screens.
 * Top bar, content area, and bottom action area all align to `--flow-width`.
 */
export function FlowShell({ top, bottom, children, onSubmit, contentClassName }: FlowShellProps) {
  const inner = (
    <>
      <header className={cn(COLUMN_CLASS, "pt-[max(1.25rem,env(safe-area-inset-top))]")}>
        {top}
      </header>
      <div className={cn(COLUMN_CLASS, "flex flex-1 flex-col py-6", contentClassName)}>
        {children}
      </div>
      {bottom ? (
        <footer
          className={cn(
            COLUMN_CLASS,
            "sticky bottom-0 bg-background/95 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur-xs",
          )}
        >
          <div className="flex w-full flex-col gap-3">{bottom}</div>
        </footer>
      ) : null}
    </>
  )

  if (onSubmit) {
    return (
      <form className="flex min-h-dvh w-full flex-col bg-background" onSubmit={onSubmit}>
        {inner}
      </form>
    )
  }

  return <main className="flex min-h-dvh w-full flex-col bg-background">{inner}</main>
}
