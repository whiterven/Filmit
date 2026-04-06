"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { db } from "@/lib/firebase"
import { doc, onSnapshot } from "firebase/firestore"
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors"
import { Loader2, ArrowLeft, Settings, FolderOpen } from "lucide-react"
import { ProgressBar } from "@/components/ui/progress-bar"
import { ScriptWorkspace } from "@/components/workspace/script-workspace"
import { ImageWorkspace } from "@/components/workspace/image-workspace"
import { VideoWorkspace } from "@/components/workspace/video-workspace"
import { AssemblyWorkspace } from "@/components/workspace/assembly-workspace"

export default function ProjectWorkspace() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const [project, setProject] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'pipeline' | 'files' | 'settings'>('pipeline')

  useEffect(() => {
    if (!user || !params.id) return

    const unsubscribe = onSnapshot(
      doc(db, "projects", params.id as string),
      (docSnap) => {
        if (docSnap.exists()) {
          setProject({ id: docSnap.id, ...docSnap.data() })
        } else {
          router.push("/")
        }
        setLoading(false)
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `projects/${params.id}`)
      }
    )

    return () => unsubscribe()
  }, [user, params.id, router])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cinema-black">
        <Loader2 className="h-8 w-8 animate-spin text-director-orange" />
      </div>
    )
  }

  if (!project) return null

  const STAGES = ['Script', 'Images', 'Video', 'Assembly']

  return (
    <div className="flex min-h-screen flex-col bg-cinema-black">
      {/* Sticky Top: Pipeline Progress */}
      <div className="sticky top-0 z-20 bg-cinema-black/90 backdrop-blur-md border-b border-border-dark px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          {STAGES.map((stageName, idx) => {
            const stageNum = idx + 1
            const isActive = project.currentStage === stageNum
            const isCompleted = project.currentStage > stageNum
            
            return (
              <div key={stageName} className="flex flex-col items-center flex-1">
                <span className={`text-[11px] font-semibold uppercase tracking-[0.5px] mb-1 ${
                  isActive ? 'text-director-orange' : 
                  isCompleted ? 'text-film-gold' : 'text-text-muted'
                }`}>
                  {stageName}
                </span>
              </div>
            )
          })}
        </div>
        <ProgressBar 
          value={(project.currentStage / 4) * 100} 
          indicatorColor={project.currentStage === 4 && project.status === 'Completed' ? 'bg-film-gold' : 'bg-director-orange'}
        />
      </div>

      {/* Workspace Content */}
      <div className="flex-1 overflow-y-auto pb-20">
        {activeTab === 'pipeline' && (
          <>
            {project.currentStage === 1 && <ScriptWorkspace project={project} />}
            {project.currentStage === 2 && <ImageWorkspace project={project} />}
            {project.currentStage === 3 && <VideoWorkspace project={project} />}
            {project.currentStage === 4 && <AssemblyWorkspace project={project} />}
          </>
        )}
        {activeTab === 'files' && (
          <div className="p-6 text-center text-text-secondary">
            <h2 className="text-xl font-bold text-text-primary mb-4">Project Files</h2>
            <p>File search and document management coming soon.</p>
          </div>
        )}
        {activeTab === 'settings' && (
          <div className="p-6 text-center text-text-secondary">
            <h2 className="text-xl font-bold text-text-primary mb-4">Project Settings</h2>
            <p>Project and agent configuration coming soon.</p>
          </div>
        )}
      </div>

      {/* Persistent Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-20 flex h-16 items-center justify-between border-t border-border-dark bg-deep-surface px-4">
        <button 
          onClick={() => router.push("/")}
          className="flex flex-col items-center justify-center text-slate-blue hover:text-text-primary transition-colors w-16"
        >
          <ArrowLeft className="h-5 w-5 mb-1" />
          <span className="text-[10px] font-medium uppercase">Back</span>
        </button>
        
        <button 
          onClick={() => setActiveTab('pipeline')}
          className={`flex flex-col items-center justify-center transition-colors w-16 ${activeTab === 'pipeline' ? 'text-director-orange' : 'text-slate-blue hover:text-text-primary'}`}
        >
          <div className="h-5 w-5 mb-1 flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          </div>
          <span className="text-[10px] font-medium uppercase">Pipeline</span>
        </button>

        <button 
          onClick={() => setActiveTab('files')}
          className={`flex flex-col items-center justify-center transition-colors w-16 ${activeTab === 'files' ? 'text-director-orange' : 'text-slate-blue hover:text-text-primary'}`}
        >
          <FolderOpen className="h-5 w-5 mb-1" />
          <span className="text-[10px] font-medium uppercase">Files</span>
        </button>

        <button 
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center justify-center transition-colors w-16 ${activeTab === 'settings' ? 'text-director-orange' : 'text-slate-blue hover:text-text-primary'}`}
        >
          <Settings className="h-5 w-5 mb-1" />
          <span className="text-[10px] font-medium uppercase">Settings</span>
        </button>
      </div>
    </div>
  )
}
