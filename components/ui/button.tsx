import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-[10px] text-[14px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-director-orange disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] duration-150",
  {
    variants: {
      variant: {
        default: "bg-director-orange text-white hover:bg-director-orange/90",
        secondary: "bg-transparent border-[1.5px] border-slate-blue text-slate-blue hover:bg-slate-blue/10",
        approve: "bg-film-gold text-cinema-black hover:bg-film-gold/90",
        reject: "bg-error-red text-white hover:bg-error-red/90",
        ghost: "hover:bg-deep-surface text-text-primary",
        link: "text-slate-blue underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2 w-full",
        sm: "h-8 rounded-md px-3 w-auto text-[12px]",
        lg: "h-11 rounded-md px-8 w-full",
        icon: "h-9 w-9 rounded-full",
        auto: "h-10 px-6 w-auto",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
