import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.5px] transition-colors focus:outline-none focus:ring-2 focus:ring-director-orange focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-director-orange text-white",
        secondary:
          "border-transparent bg-slate-blue text-white",
        outline: "text-text-secondary border-border-dark",
        gold: "border-transparent bg-film-gold text-cinema-black",
        red: "border-transparent bg-error-red text-white",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
