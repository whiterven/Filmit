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

interface VideoWorkspaceProps {
  project: any
}

export function VideoWorkspace({ project }: VideoWorkspaceProps) {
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
      // Only care about shots that were approved in image stage
      const validShots = loadedShots.filter(s => s.status !== 'skipped' && s.imageUrl)
      setShots(validShots)
      
      // Find first unapproved shot for video
      const firstPending = validShots.findIndex(s => 
        ['image_approved', 'video_generating', 'video_review'].includes(s.status)
      )
      if (firstPending !== -1) {
        setCurrentIndex(firstPending)
        if (validShots[firstPending].status === 'image_approved') {
          generateVideo(validShots[firstPending])
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "shots")
    })

    return () => unsubscribe()
  }, [project.id])

  const generateVideo = async (shot: any, customPrompt?: string) => {
    if (isGenerating) return
    setIsGenerating(true)
    
    try {
      await updateDoc(doc(db, "shots", shot.id), { status: "video_generating" })
      
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY })
      
      const prompt = customPrompt ? `${shot.videoPrompt}. ${customPrompt}` : shot.videoPrompt
      
      // Extract base64 from data URL
      const base64Data = shot.imageUrl.split(',')[1]
      const mimeType = shot.imageUrl.split(';')[0].split(':')[1]

      let operation = await ai.models.generateVideos({
        model: project.settings?.defaultVideoModel || "veo-3.1-lite-generate-preview",
        prompt: prompt,
        image: {
          imageBytes: base64Data,
          mimeType: mimeType,
        },
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      })

      // Poll for completion
      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000))
        operation = await ai.operations.getVideosOperation({operation: operation})
      }

      const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri
      
      if (videoUri) {
        // Fetch the video to get a blob/data URL or store the URI and fetch with API key when playing
        // For simplicity in this demo, we'll store the URI and the client will need to fetch it with the API key
        await updateDoc(doc(db, "shots", shot.id), { 
          status: "video_review",
          videoUrl: videoUri,
          updatedAt: new Date()
        })
      } else {
        throw new Error("No video generated")
      }
    } catch (error: any) {
      console.error(error)
      toast.error("Failed to generate video")
      await updateDoc(doc(db, "shots", shot.id), { status: "image_approved" })
    } finally {
      setIsGenerating(false)
      setShowEditNote(false)
      setEditNote("")
    }
  }

  const handleApprove = async (shot: any) => {
    try {
      await updateDoc(doc(db, "shots", shot.id), { 
        status: "video_approved",
        updatedAt: new Date()
      })
      
      const allDone = shots.every(s => s.id === shot.id || ['video_approved', 'skipped'].includes(s.status))
      if (allDone) {
        toast.success("All videos approved!")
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
        currentStage: 4,
        updatedAt: new Date()
      })
      toast.success("Proceeding to Assembly")
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `projects/${project.id}`)
    }
  }

  const currentShot = shots[currentIndex]
  const approvedCount = shots.filter(s => s.status === 'video_approved').length
  const skippedCount = shots.filter(s => s.status === 'skipped').length
  const isAllComplete = shots.length > 0 && (approvedCount + skippedCount === shots.length)

  return (
    <div className="p-4 space-y-6">
      <AgentStatusCard 
        agentName="Video Agent"
        status={isAllComplete ? `Generation complete — ${approvedCount} approved, ${skippedCount} skipped` : "Generating clips"}
        isWorking={isGenerating}
        isComplete={isAllComplete}
      />

      {!isAllComplete && currentShot && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-[12px] text-text-secondary font-medium">
            <span>Clip {currentIndex + 1} of {shots.length}</span>
            <span>{approvedCount} approved, {skippedCount} skipped</span>
          </div>

          <Card className="overflow-hidden">
            <div className="p-4 border-b border-border-dark flex gap-4">
              <div className="w-24 h-14 shrink-0 rounded overflow-hidden">
                <img src={currentShot.imageUrl} alt="Reference" className="w-full h-full object-cover opacity-80" />
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-text-primary mb-1">Shot {currentShot.shotNumber}</h3>
                <p className="text-[12px] text-text-secondary line-clamp-2">{currentShot.videoPrompt}</p>
              </div>
            </div>
            
            <div className="relative aspect-video bg-cinema-black flex items-center justify-center overflow-hidden">
              {currentShot.status === 'video_generating' || isGenerating ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-deep-surface">
                  <div className="w-full h-1 bg-cinema-black absolute bottom-0">
                    <motion.div 
                      className="h-full bg-director-orange"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 30, ease: "linear" }}
                    />
                  </div>
                  <div className="absolute flex flex-col items-center">
                    <div className="h-12 w-12 rounded-full border-2 border-director-orange border-t-transparent animate-spin mb-3" />
                    <span className="text-[12px] font-medium text-director-orange uppercase tracking-wider">Agent is rendering your clip...</span>
                    <span className="text-[10px] text-text-muted mt-2">This may take a few minutes</span>
                  </div>
                </div>
              ) : currentShot.videoUrl ? (
                <VideoPlayer uri={currentShot.videoUrl} />
              ) : null}
            </div>

            {currentShot.status === 'video_review' && !isGenerating && (
              <div className="p-4 space-y-3 bg-deep-surface">
                <Button variant="approve" onClick={() => handleApprove(currentShot)} className="h-12 text-[15px]">
                  <Check className="mr-2 h-5 w-5" /> Approve clip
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
                      <Button onClick={() => generateVideo(currentShot, editNote)} className="w-auto px-4">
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
                  <SkipForward className="mr-2 h-4 w-4" /> Skip this clip
                </button>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Approved Strip */}
      {approvedCount > 0 && (
        <div className="space-y-2">
          <h4 className="text-[12px] font-medium text-text-secondary uppercase tracking-wider">Approved Clips</h4>
          <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
            {shots.filter(s => s.status === 'video_approved').map(shot => (
              <div key={shot.id} className="relative h-20 w-36 shrink-0 rounded-md overflow-hidden snap-start border border-border-dark">
                <img src={shot.imageUrl} alt={`Shot ${shot.shotNumber}`} className="w-full h-full object-cover opacity-50" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-6 h-6 rounded-full bg-cinema-black/80 flex items-center justify-center">
                    <div className="w-0 h-0 border-t-4 border-t-transparent border-l-6 border-l-white border-b-4 border-b-transparent ml-1" />
                  </div>
                </div>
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
            Proceed to Assembly
          </Button>
        </motion.div>
      )}
    </div>
  )
}

function VideoPlayer({ uri }: { uri: string }) {
  const [videoSrc, setVideoSrc] = useState<string>("")

  useEffect(() => {
    const fetchVideo = async () => {
      try {
        const res = await fetch(uri, {
          headers: {
            'x-goog-api-key': process.env.NEXT_PUBLIC_GEMINI_API_KEY || ''
          }
        })
        const blob = await res.blob()
        setVideoSrc(URL.createObjectURL(blob))
      } catch (e) {
        console.error("Failed to fetch video", e)
      }
    }
    fetchVideo()
  }, [uri])

  if (!videoSrc) {
    return <div className="animate-pulse bg-deep-surface w-full h-full" />
  }

  return (
    <video 
      src={videoSrc} 
      autoPlay 
      loop 
      muted 
      controls 
      className="w-full h-full object-cover"
    />
  )
}
