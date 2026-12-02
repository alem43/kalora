import * as React from "react"

import { cn } from "@/lib/utils"

/** Decorative loading mark. Pair it with aria-busy or status text. */
function RingLoader({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <svg
      data-slot="ring-loader"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("size-4 shrink-0", className)}
      {...props}
    >
      <circle cx="12" cy="12" r="4" fill="currentColor" />
      <circle
        cx="12"
        cy="12"
        r="9.5"
        stroke="currentColor"
        strokeWidth="2"
        className="origin-center animate-ring-out"
      />
    </svg>
  )
}

export { RingLoader }
