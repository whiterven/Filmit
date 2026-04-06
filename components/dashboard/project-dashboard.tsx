"use client"

import { useState, useEffect } from "react"
import { motion } from "motion/react"
import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Avatar } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ProgressBar } from "@/components/ui/progress-bar"
import { Plus, Clapperboard, LogOut } from "lucide-react"
import { collection, query, where, orderBy, onSnapshot } from "firebase/firestore"
import { db, auth } from "@/lib/firebase"
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors"
import { format } from "date-fns"
import { NewProjectSheet } from "./new-project-sheet"
import { signOut } from "firebase/auth"

export function ProjectDashboard() {
  const { user } = useAuth()
  const [projects, setProjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false)
  const [showAccountMenu, setShowAccountMenu] = useState(false)

  useEffect(() => {
    if (!user) return

    const q = query(
      collection(db, "projects"),
      where("ownerId", "==", user.uid),
      orderBy("updatedAt", "desc")
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as any))
      setProjects(projs)
      setLoading(false)
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "projects")
    })

    return () => unsubscribe()
  }, [user])

  const handleSignOut = () => {
    signOut(auth)
  }

  return (
    <div className="min-h-screen bg-cinema-black pb-24">
      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between bg-cinema-black/80 p-6 backdrop-blur-md">
        <h1 className="text-[20px] font-bold text-director-orange tracking-tight">FilmForge</h1>
        <div className="relative">
          <button onClick={() => setShowAccountMenu(!showAccountMenu)}>
            <Avatar 
              src={user?.photoURL} 
              fallback={user?.displayName || user?.email || "?"} 
              size="sm" 
            />
          </button>
          {showAccountMenu && (
            <div className="absolute right-0 mt-2 w-48 rounded-md bg-raised-surface border border-border-dark shadow-lg py-1 z-50">
              <div className="px-4 py-2 border-b border-border-dark">
                <p className="text-sm font-medium text-text-primary truncate">{user?.displayName || "Director"}</p>
                <p className="text-xs text-text-secondary truncate">{user?.email}</p>
              </div>
              <button 
                onClick={handleSignOut}
                className="w-full text-left px-4 py-2 text-sm text-error-red hover:bg-deep-surface flex items-center"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="h-32 animate-pulse bg-deep-surface" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-director-orange/50 text-director-orange">
              <Clapperboard className="h-10 w-10" />
            </div>
            <h2 className="mb-2 text-[20px] font-semibold text-text-primary">No projects yet</h2>
            <p className="mb-8 text-[14px] text-text-secondary">Start your first production</p>
            <Button onClick={() => setIsNewProjectOpen(true)} className="w-auto px-8">
              Create project
            </Button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {projects.map((project) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => window.location.href = `/project/${project.id}`}
                className="cursor-pointer"
              >
                <Card className="hover:border-slate-blue/50 transition-colors">
                  <div className="p-5">
                    <div className="mb-3 flex items-start justify-between">
                      <div>
                        <h3 className="text-[15px] font-semibold text-text-primary mb-1">{project.title}</h3>
                        <p className="text-[12px] text-text-secondary">{project.type}</p>
                      </div>
                      <Badge variant={
                        project.status === 'Completed' ? 'gold' : 
                        project.status === 'In Production' ? 'default' : 'secondary'
                      }>
                        {project.status}
                      </Badge>
                    </div>
                    
                    <div className="mb-4">
                      <div className="mb-1.5 flex justify-between text-[11px] font-medium uppercase tracking-[0.5px] text-text-secondary">
                        <span>Stage {project.currentStage} of 4</span>
                        <span>{['Script', 'Images', 'Video', 'Assembly'][project.currentStage - 1]}</span>
                      </div>
                      <ProgressBar value={(project.currentStage / 4) * 100} />
                    </div>
                    
                    <div className="flex items-center justify-between text-[12px] text-text-muted">
                      <span>Edited {format(project.updatedAt?.toDate() || new Date(), 'MMM d, yyyy')}</span>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* FAB */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsNewProjectOpen(true)}
        className="fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-director-orange text-white shadow-lg shadow-director-orange/20"
      >
        <Plus className="h-6 w-6" />
      </motion.button>

      <NewProjectSheet 
        isOpen={isNewProjectOpen} 
        onClose={() => setIsNewProjectOpen(false)} 
      />
    </div>
  )
}
