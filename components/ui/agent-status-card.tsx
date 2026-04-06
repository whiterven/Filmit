"use client"

import * as React from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { Card } from "./card"
import { CheckCircle2, Loader2 } from "lucide-react"

interface AgentStatusCardProps {
  agentName: string
  status: string
  isWorking: boolean
  isComplete?: boolean
  className?: string
}

export function AgentStatusCard({ agentName, status, isWorking, isComplete, className }: AgentStatusCardProps) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex items-center p-4 gap-4">
        <div className="relative flex-shrink-0">
          {isWorking && (
            <motion.div
              className="absolute -inset-1 rounded-full bg-director-orange/30"
              animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
          )}
          <div className={cn(
            "relative flex h-12 w-12 items-center justify-center rounded-full border-2",
            isComplete ? "border-film-gold bg-film-gold/10 text-film-gold" :
            isWorking ? "border-director-orange bg-director-orange/10 text-director-orange" :
            "border-slate-blue bg-slate-blue/10 text-slate-blue"
          )}>
            {isComplete ? (
              <CheckCircle2 className="h-6 w-6" />
            ) : isWorking ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <div className="h-4 w-4 rounded-full bg-current" />
            )}
          </div>
        </div>
        <div className="flex flex-col">
          <span className="text-[12px] font-medium uppercase tracking-[0.5px] text-text-secondary">
            {agentName}
          </span>
          <span className={cn(
            "text-[15px] font-semibold",
            isComplete ? "text-film-gold" : "text-text-primary"
          )}>
            {status}
          </span>
        </div>
      </div>
    </Card>
  )
}
