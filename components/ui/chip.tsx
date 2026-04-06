import * as React from "react"
import { cn } from "@/lib/utils"

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean
}

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  ({ className, selected, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-full px-4 py-2 text-[14px] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-director-orange focus:ring-offset-2 focus:ring-offset-cinema-black",
          selected
            ? "bg-director-orange text-white"
            : "bg-deep-surface text-text-secondary hover:bg-raised-surface hover:text-text-primary border border-border-dark",
          className
        )}
        {...props}
      >
        {children}
      </button>
    )
  }
)
Chip.displayName = "Chip"
