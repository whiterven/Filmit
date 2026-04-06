import * as React from "react"
import { cn } from "@/lib/utils"
import { motion } from "motion/react"

interface ProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number
  max?: number
  indicatorColor?: string
}

export function ProgressBar({ value, max = 100, indicatorColor = "bg-director-orange", className, ...props }: ProgressBarProps) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100)

  return (
    <div
      className={cn("relative h-2 w-full overflow-hidden rounded-full bg-deep-surface border border-border-dark", className)}
      {...props}
    >
      <motion.div
        className={cn("h-full w-full flex-1 transition-all", indicatorColor)}
        initial={{ x: "-100%" }}
        animate={{ x: `-${100 - percentage}%` }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
      />
    </div>
  )
}
