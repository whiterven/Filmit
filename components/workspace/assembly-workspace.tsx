"use client"

import { useState, useEffect } from "react"
import { AgentStatusCard } from "@/components/ui/agent-status-card"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { db } from "@/lib/firebase"
import { collection, doc, query, where, orderBy, onSnapshot, updateDoc } from "firebase/firestore"
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors"
import { toast } from "sonner"
import { motion } from "motion/react"
import { Download, Film, GripVertical } from "lucide-react"

interface AssemblyWorkspaceProps {
  project: any
}

export function AssemblyWorkspace({ project }: AssemblyWorkspaceProps) {
  const [shots, setShots] = useState<any[]>([])
  const [isComplete, setIsComplete] = useState(false)

  const completeProject = async () => {
    try {
      await updateDoc(doc(db, "projects", project.id), {
        status: "Completed",
        updatedAt: new Date()
      })
      setIsComplete(true)
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `projects/${project.id}`)
    }
  }

  useEffect(() => {
    const q = query(
      collection(db, "shots"),
      where("projectId", "==", project.id),
      orderBy("shotNumber", "asc")
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedShots = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any))
      const approvedShots = loadedShots.filter(s => s.status === 'video_approved')
      setShots(approvedShots)
      
      if (project.status === 'Completed') {
        setIsComplete(true)
      } else if (approvedShots.length > 0) {
        // Auto-complete assembly for now
        completeProject()
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "shots")
    })

    return () => unsubscribe()
  }, [project.id, project.status])

  const handleDownloadManifest = () => {
    const manifest = {
      projectId: project.id,
      title: project.title,
      clips: shots.map(s => ({
        shotNumber: s.shotNumber,
        sceneNumber: s.sceneNumber,
        description: s.description,
        videoUrl: s.videoUrl,
        imageUrl: s.imageUrl,
        durationEstimate: s.durationEstimate
      }))
    }
    
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${project.title.replace(/\s+/g, '_').toLowerCase()}_manifest.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="p-4 space-y-6">
      <AgentStatusCard 
        agentName="Assembly Agent"
        status={isComplete ? "Production complete" : "Organizing your production"}
        isWorking={!isComplete}
        isComplete={isComplete}
      />

      {isComplete && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="p-6 text-center border-film-gold/30 bg-film-gold/5">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-film-gold/20 text-film-gold">
              <Film className="h-8 w-8" />
            </div>
            <h2 className="text-[20px] font-bold text-text-primary mb-2">Production Complete</h2>
            <p className="text-[14px] text-text-secondary mb-6">
              Your film is ready. {shots.length} clips have been assembled.
            </p>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-cinema-black rounded-lg p-3 border border-border-dark">
                <span className="block text-[24px] font-bold text-director-orange">{shots.length}</span>
                <span className="text-[11px] text-text-muted uppercase tracking-wider">Total Clips</span>
              </div>
              <div className="bg-cinema-black rounded-lg p-3 border border-border-dark">
                <span className="block text-[24px] font-bold text-director-orange">~{shots.length * 5}s</span>
                <span className="text-[11px] text-text-muted uppercase tracking-wider">Est. Runtime</span>
              </div>
            </div>

            <div className="space-y-3">
              <Button onClick={handleDownloadManifest} className="w-full">
                <Download className="mr-2 h-4 w-4" /> Download clip manifest
              </Button>
              <Button variant="secondary" className="w-full">
                View all clips
              </Button>
            </div>
          </Card>
        </motion.div>
      )}

      <div className="space-y-2">
        <h3 className="text-[14px] font-semibold text-text-primary mb-3">Clip Sequence</h3>
        {shots.map((shot, index) => (
          <div key={shot.id} className="flex items-center gap-3 bg-deep-surface p-2 rounded-lg border border-border-dark">
            <div className="cursor-grab text-text-muted hover:text-text-primary p-1">
              <GripVertical className="h-4 w-4" />
            </div>
            <div className="w-16 h-10 shrink-0 rounded overflow-hidden bg-cinema-black relative">
              <img src={shot.imageUrl} alt={`Shot ${shot.shotNumber}`} className="w-full h-full object-cover opacity-70" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-cinema-black/80 flex items-center justify-center">
                  <div className="w-0 h-0 border-t-[3px] border-t-transparent border-l-[4px] border-l-white border-b-[3px] border-b-transparent ml-0.5" />
                </div>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-center mb-0.5">
                <span className="text-[13px] font-medium text-text-primary truncate">Shot {shot.shotNumber}</span>
                <span className="text-[11px] text-text-muted">{shot.durationEstimate || '~5s'}</span>
              </div>
              <p className="text-[11px] text-text-secondary truncate">Scene {shot.sceneNumber}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
