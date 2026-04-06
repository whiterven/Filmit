"use client"

import { useState, useEffect } from "react"
import { AgentStatusCard } from "@/components/ui/agent-status-card"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { db } from "@/lib/firebase"
import { collection, doc, query, where, orderBy, onSnapshot, updateDoc } from "firebase/firestore"
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors"
import { GoogleGenAI } from "@google/genai"
import { toast } from "sonner"
import { motion, AnimatePresence } from "motion/react"
import { Check, RotateCcw, SkipForward } from "lucide-react"
import Image from "next/image"

interface ImageWorkspaceProps {
  project: any
}

export function ImageWorkspace({ project }: ImageWorkspaceProps) {
  const [shots, setShots] = useState<any[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isGenerating, setIsGenerating] = useState(false)
  const [editNote, setEditNote] = useState("")
  const [showEditNote, setShowEditNote] = useState(false)

  useEffect(() => {
    const q = query(
      collection(db, "shots"),
      where("projectId", "==", project.id),
      orderBy("shotNumber", "asc")
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedShots = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any))
      setShots(loadedShots)
      
      // Find first unapproved shot
      const firstPending = loadedShots.findIndex(s => 
        ['pending', 'image_generating', 'image_review'].includes(s.status)
      )
      if (firstPending !== -1) {
        setCurrentIndex(firstPending)
        if (loadedShots[firstPending].status === 'pending') {
          generateImage(loadedShots[firstPending])
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "shots")
    })

    return () => unsubscribe()
  }, [project.id])

  const generateImage = async (shot: any, customPrompt?: string) => {
    if (isGenerating) return
    setIsGenerating(true)
    
    try {
      await updateDoc(doc(db, "shots", shot.id), { status: "image_generating" })
      
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY })
      
      const prompt = customPrompt ? `${shot.imagePrompt}. ${customPrompt}` : shot.imagePrompt
      
      const response = await ai.models.generateContent({
        model: project.settings?.defaultImageModel || "gemini-3.1-flash-image-preview",
        contents: prompt,
        config: {
          imageConfig: {
            aspectRatio: "16:9",
            imageSize: "1K"
          }
        }
      })

      let imageUrl = ""
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`
          break
        }
      }

      if (imageUrl) {
        await updateDoc(doc(db, "shots", shot.id), { 
          status: "image_review",
          imageUrl: imageUrl,
          updatedAt: new Date()
        })
      } else {
        throw new Error("No image generated")
      }
    } catch (error: any) {
      console.error(error)
      toast.error("Failed to generate image")
      await updateDoc(doc(db, "shots", shot.id), { status: "pending" })
    } finally {
      setIsGenerating(false)
      setShowEditNote(false)
      setEditNote("")
    }
  }

  const handleApprove = async (shot: any) => {
    try {
      await updateDoc(doc(db, "shots", shot.id), { 
        status: "image_approved",
        updatedAt: new Date()
      })
      
      // Check if all done
      const allDone = shots.every(s => s.id === shot.id || ['image_approved', 'skipped'].includes(s.status))
      if (allDone) {
        toast.success("All images approved!")
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `shots/${shot.id}`)
    }
  }

  const handleSkip = async (shot: any) => {
    try {
      await updateDoc(doc(db, "shots", shot.id), { 
        status: "skipped",
        updatedAt: new Date()
      })
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `shots/${shot.id}`)
    }
  }

  const handleCompleteStage = async () => {
    try {
      await updateDoc(doc(db, "projects", project.id), {
        currentStage: 3,
        updatedAt: new Date()
      })
      toast.success("Proceeding to Video Generation")
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `projects/${project.id}`)
    }
  }

  const currentShot = shots[currentIndex]
  const approvedCount = shots.filter(s => s.status === 'image_approved').length
  const skippedCount = shots.filter(s => s.status === 'skipped').length
  const isAllComplete = shots.length > 0 && (approvedCount + skippedCount === shots.length)

  return (
    <div className="p-4 space-y-6">
      <AgentStatusCard 
        agentName="Image Agent"
        status={isAllComplete ? `Generation complete — ${approvedCount} approved, ${skippedCount} skipped` : "Generating reference frames"}
        isWorking={isGenerating}
        isComplete={isAllComplete}
      />

      {!isAllComplete && currentShot && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-[12px] text-text-secondary font-medium">
            <span>Shot {currentIndex + 1} of {shots.length}</span>
            <span>{approvedCount} approved, {skippedCount} skipped</span>
          </div>

          <Card className="overflow-hidden">
            <div className="p-4 border-b border-border-dark">
              <h3 className="text-[15px] font-semibold text-text-primary mb-1">Shot {currentShot.shotNumber}</h3>
              <p className="text-[12px] text-text-secondary line-clamp-2">{currentShot.imagePrompt}</p>
            </div>
            
            <div className="relative aspect-video bg-cinema-black flex items-center justify-center overflow-hidden">
              {currentShot.status === 'image_generating' || isGenerating ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-deep-surface">
                  <div className="w-full h-full animate-pulse bg-raised-surface" />
                  <div className="absolute flex flex-col items-center">
                    <div className="h-12 w-12 rounded-full border-2 border-director-orange border-t-transparent animate-spin mb-3" />
                    <span className="text-[12px] font-medium text-director-orange uppercase tracking-wider">Agent is generating your image...</span>
                  </div>
                </div>
              ) : currentShot.imageUrl ? (
                <img 
                  src={currentShot.imageUrl} 
                  alt={`Shot ${currentShot.shotNumber}`}
                  className="w-full h-full object-cover"
                />
              ) : null}
            </div>

            {currentShot.status === 'image_review' && !isGenerating && (
              <div className="p-4 space-y-3 bg-deep-surface">
                <Button variant="approve" onClick={() => handleApprove(currentShot)} className="h-12 text-[15px]">
                  <Check className="mr-2 h-5 w-5" /> Approve
                </Button>
                
                <AnimatePresence>
                  {showEditNote ? (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="flex gap-2 overflow-hidden"
                    >
                      <input 
                        type="text"
                        value={editNote}
                        onChange={(e) => setEditNote(e.target.value)}
                        placeholder="What should change?"
                        className="flex-1 rounded-[10px] border border-border-dark bg-cinema-black px-3 text-[14px] text-text-primary focus:outline-none focus:ring-2 focus:ring-director-orange"
                      />
                      <Button onClick={() => generateImage(currentShot, editNote)} className="w-auto px-4">
                        Regenerate
                      </Button>
                    </motion.div>
                  ) : (
                    <Button variant="secondary" onClick={() => setShowEditNote(true)}>
                      <RotateCcw className="mr-2 h-4 w-4" /> Regenerate
                    </Button>
                  )}
                </AnimatePresence>

                <button 
                  onClick={() => handleSkip(currentShot)}
                  className="w-full py-2 text-[14px] text-text-muted hover:text-text-primary transition-colors flex items-center justify-center"
                >
                  <SkipForward className="mr-2 h-4 w-4" /> Skip this shot
                </button>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Approved Strip */}
      {approvedCount > 0 && (
        <div className="space-y-2">
          <h4 className="text-[12px] font-medium text-text-secondary uppercase tracking-wider">Approved Frames</h4>
          <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
            {shots.filter(s => s.status === 'image_approved').map(shot => (
              <div key={shot.id} className="relative h-20 w-36 shrink-0 rounded-md overflow-hidden snap-start border border-border-dark">
                <img src={shot.imageUrl} alt={`Shot ${shot.shotNumber}`} className="w-full h-full object-cover" />
                <div className="absolute bottom-1 right-1 bg-cinema-black/80 rounded px-1.5 py-0.5 text-[10px] font-bold text-film-gold">
                  ✓ {shot.shotNumber}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isAllComplete && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="pt-4">
          <Button variant="approve" onClick={handleCompleteStage} size="lg">
            Proceed to video generation
          </Button>
        </motion.div>
      )}
    </div>
  )
}
