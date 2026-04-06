"use client"

import { useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { WelcomeScreen } from "@/components/auth/welcome-screen"
import { SignInScreen } from "@/components/auth/sign-in-screen"
import { SignUpScreen } from "@/components/auth/sign-up-screen"
import { ProjectDashboard } from "@/components/dashboard/project-dashboard"
import { Loader2 } from "lucide-react"

type AuthView = "welcome" | "signin" | "signup"

export default function Home() {
  const { user, loading } = useAuth()
  const [authView, setAuthView] = useState<AuthView>("welcome")

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cinema-black">
        <Loader2 className="h-8 w-8 animate-spin text-director-orange" />
      </div>
    )
  }

  if (user) {
    return <ProjectDashboard />
  }

  if (authView === "welcome") {
    return <WelcomeScreen onNavigate={setAuthView} />
  }

  if (authView === "signin") {
    return <SignInScreen onNavigate={setAuthView} />
  }

  if (authView === "signup") {
    return <SignUpScreen onNavigate={setAuthView} />
  }

  return null
}
