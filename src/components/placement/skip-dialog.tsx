"use client"

import type { RefObject } from "react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { Button } from "@/components/ui/button"

interface SkipPlacementDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirmSkip: () => void
  returnFocusRef: RefObject<HTMLButtonElement | null>
}

export function SkipPlacementDialog({
  open,
  onOpenChange,
  onConfirmSkip,
  returnFocusRef,
}: SkipPlacementDialogProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-modal="true"
          onCloseAutoFocus={(event) => {
            if (returnFocusRef.current) {
              event.preventDefault()
              returnFocusRef.current.focus()
            }
          }}
          className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2.5rem)] max-w-[var(--flow-width)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-xl outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <div className="flex w-full flex-col gap-3">
            <DialogPrimitive.Title className="text-xl font-semibold tracking-tight text-foreground">
              Skip the placement?
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="text-[15px]/6 text-muted-foreground">
              It only takes a few minutes and helps us find the right lessons for your English
              level.
            </DialogPrimitive.Description>
            <p className="text-[15px]/6 text-muted-foreground" lang="hi">
              इसमें बस कुछ मिनट लगते हैं और यह आपके स्तर के हिसाब से सही पाठ चुनने में मदद करता है।
            </p>
          </div>
          <div className="mt-6 flex w-full flex-col gap-3">
            <Button
              type="button"
              variant="indigo"
              className="h-12 w-full text-base"
              onClick={() => onOpenChange(false)}
            >
              Continue
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-12 w-full text-base"
              onClick={onConfirmSkip}
            >
              I&apos;ll do it later
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
