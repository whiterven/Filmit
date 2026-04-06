import { Button } from "@/components/ui/button"
import { motion } from "motion/react"

interface WelcomeScreenProps {
  onNavigate: (view: "signin" | "signup") => void
}

export function WelcomeScreen({ onNavigate }: WelcomeScreenProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: "easeOut" }}
      className="flex min-h-screen flex-col items-center justify-center bg-cinema-black p-6"
    >
      <div className="flex flex-1 flex-col items-center justify-center w-full max-w-sm text-center">
        <h1 className="text-[28px] font-extrabold text-director-orange tracking-tight mb-2">
          FilmForge
        </h1>
        <p className="text-[16px] text-text-secondary mb-12">
          Your AI film crew. You direct.
        </p>
      </div>

      <div className="w-full max-w-sm space-y-4 pb-8">
        <Button onClick={() => onNavigate("signup")} size="lg">
          Get started
        </Button>
        <div className="text-center">
          <button 
            onClick={() => onNavigate("signin")}
            className="text-[14px] text-slate-blue hover:text-text-primary transition-colors"
          >
            Sign in
          </button>
        </div>
      </div>
    </motion.div>
  )
}
