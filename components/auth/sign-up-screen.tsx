import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { motion } from "motion/react"
import { createUserWithEmailAndPassword, updateProfile, signInWithPopup, GoogleAuthProvider } from "firebase/auth"
import { auth } from "@/lib/firebase"
import { toast } from "sonner"
import { ArrowLeft } from "lucide-react"

interface SignUpScreenProps {
  onNavigate: (view: "welcome" | "signin") => void
}

export function SignUpScreen({ onNavigate }: SignUpScreenProps) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirmPassword) {
      toast.error("Passwords do not match")
      return
    }
    setLoading(true)
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      await updateProfile(userCredential.user, { displayName: name })
      // AuthProvider will handle creating the user document
    } catch (error: any) {
      toast.error(error.message || "Failed to sign up")
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    try {
      const provider = new GoogleAuthProvider()
      await signInWithPopup(auth, provider)
    } catch (error: any) {
      toast.error(error.message || "Failed to sign up with Google")
    }
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: "easeOut" }}
      className="flex min-h-screen flex-col bg-cinema-black p-6"
    >
      <div className="pt-8 pb-6">
        <button 
          onClick={() => onNavigate("welcome")}
          className="flex items-center text-slate-blue hover:text-text-primary transition-colors"
        >
          <ArrowLeft className="mr-2 h-5 w-5" />
          Back
        </button>
      </div>

      <div className="flex-1 w-full max-w-sm mx-auto">
        <h2 className="text-[20px] font-bold text-text-primary mb-6">Create Account</h2>
        
        <form onSubmit={handleSignUp} className="space-y-4 mb-6">
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-text-secondary">Display Name</label>
            <Input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              required 
              placeholder="Christopher Nolan"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-text-secondary">Email</label>
            <Input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
              placeholder="director@filmforge.app"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-text-secondary">Password</label>
            <Input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              placeholder="••••••••"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-text-secondary">Confirm Password</label>
            <Input 
              type="password" 
              value={confirmPassword} 
              onChange={(e) => setConfirmPassword(e.target.value)} 
              required 
              placeholder="••••••••"
            />
          </div>
          <div className="pt-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Sign up"}
            </Button>
          </div>
        </form>

        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border-dark"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="bg-cinema-black px-2 text-text-muted">Or continue with</span>
          </div>
        </div>

        <Button variant="secondary" onClick={handleGoogleSignIn} className="w-full">
          Google
        </Button>

        <div className="mt-8 text-center">
          <button 
            onClick={() => onNavigate("signin")}
            className="text-[14px] text-slate-blue hover:text-text-primary transition-colors"
          >
            Already have an account? Sign in
          </button>
        </div>
      </div>
    </motion.div>
  )
}
