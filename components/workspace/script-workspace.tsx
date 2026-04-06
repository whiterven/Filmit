"use client"

import { useState, useEffect } from "react"
import { AgentStatusCard } from "@/components/ui/agent-status-card"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { db } from "@/lib/firebase"
import { collection, doc, writeBatch, query, where, orderBy, onSnapshot, updateDoc } from "firebase/firestore"
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors"
import { GoogleGenAI, Type } from "@google/genai"
import { toast } from "sonner"
import { motion } from "motion/react"
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`

interface ScriptWorkspaceProps {
  project: any
}

export function ScriptWorkspace({ project }: ScriptWorkspaceProps) {
  const [shots, setShots] = useState<any[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isComplete, setIsComplete] = useState(false)

  useEffect(() => {
    const q = query(
      collection(db, "shots"),
      where("projectId", "==", project.id),
      orderBy("shotNumber", "asc")
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedShots = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any))
      setShots(loadedShots)
      if (loadedShots.length > 0) {
        setIsComplete(true)
      } else if (project.scriptText || project.scriptUrl) {
        // If no shots but we have a script, start analysis
        analyzeScript()
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "shots")
    })

    return () => unsubscribe()
  }, [project.id])

  const analyzeScript = async () => {
    if (isAnalyzing || isComplete) return
    setIsAnalyzing(true)

    try {
      let scriptContent = project.scriptText
      
      if (!scriptContent && project.scriptUrl) {
        if (project.scriptUrl.toLowerCase().includes('.pdf')) {
          const loadingTask = pdfjsLib.getDocument(project.scriptUrl)
          const pdf = await loadingTask.promise
          let fullText = ''
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i)
            const textContent = await page.getTextContent()
            const pageText = textContent.items.map((item: any) => item.str).join(' ')
            fullText += pageText + '\n'
          }
          scriptContent = fullText
        } else {
          const res = await fetch(project.scriptUrl)
          scriptContent = await res.text()
        }
      }

      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY })
      
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: `Analyze this film script and extract a detailed shot list. 
        Script:
        ${scriptContent}`,
        config: {
          systemInstruction: "You are an expert film director and cinematographer. Break down the script into a sequential list of shots.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sceneNumber: { type: Type.INTEGER },
                description: { type: Type.STRING, description: "Detailed visual description of the shot" },
                characterTags: { type: Type.ARRAY, items: { type: Type.STRING } },
                environmentTags: { type: Type.ARRAY, items: { type: Type.STRING } },
                imagePrompt: { type: Type.STRING, description: "A highly detailed prompt for an AI image generator to create a reference frame" },
                videoPrompt: { type: Type.STRING, description: "A prompt for an AI video generator to animate the reference frame" },
                durationEstimate: { type: Type.STRING, description: "e.g., '~4 sec'" }
              },
              required: ["sceneNumber", "description", "characterTags", "environmentTags", "imagePrompt", "videoPrompt", "durationEstimate"]
            }
          }
        }
      })

      const generatedShots = JSON.parse(response.text || "[]")
      
      // Save to Firestore
      const batch = writeBatch(db)
      generatedShots.forEach((shot: any, index: number) => {
        const shotRef = doc(collection(db, "shots"))
        batch.set(shotRef, {
          id: shotRef.id,
          projectId: project.id,
          ownerId: project.ownerId,
          shotNumber: index + 1,
          sceneNumber: shot.sceneNumber,
          description: shot.description,
          characterTags: shot.characterTags,
          environmentTags: shot.environmentTags,
          imagePrompt: shot.imagePrompt,
          videoPrompt: shot.videoPrompt,
          durationEstimate: shot.durationEstimate,
          status: "pending",
          createdAt: new Date(),
          updatedAt: new Date()
        })
      })

      await batch.commit()
      toast.success("Script analysis complete")
    } catch (error: any) {
      console.error(error)
      toast.error("Failed to analyze script")
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleApprove = async () => {
    try {
      await updateDoc(doc(db, "projects", project.id), {
        currentStage: 2,
        updatedAt: new Date()
      })
      toast.success("Shot list approved. Moving to Image Generation.")
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `projects/${project.id}`)
    }
  }

  return (
    <div className="p-4 space-y-6">
      <AgentStatusCard 
        agentName="Script Agent"
        status={isComplete ? `Analysis complete — ${shots.length} shots extracted` : isAnalyzing ? "Reading your script..." : "Waiting to start..."}
        isWorking={isAnalyzing}
        isComplete={isComplete}
      />

      {shots.length > 0 && (
        <div className="space-y-4">
          {shots.map((shot) => (
            <motion.div key={shot.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="p-4">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">Shot {shot.shotNumber}</Badge>
                    <span className="text-[12px] text-text-secondary">Scene {shot.sceneNumber}</span>
                  </div>
                  <span className="text-[12px] text-text-muted">{shot.durationEstimate}</span>
                </div>
                
                <p className="text-[14px] text-text-primary mb-4 leading-relaxed">
                  {shot.description}
                </p>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  {shot.characterTags?.map((tag: string) => (
                    <Badge key={tag} variant="default" className="bg-director-orange/20 text-director-orange">{tag}</Badge>
                  ))}
                  {shot.environmentTags?.map((tag: string) => (
                    <Badge key={tag} variant="secondary" className="bg-slate-blue/20 text-slate-blue">{tag}</Badge>
                  ))}
                </div>

                <div className="space-y-2 bg-cinema-black rounded-lg p-3 border border-border-dark">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-text-muted block mb-1">Image Prompt</span>
                    <p className="text-[12px] text-text-secondary line-clamp-2">{shot.imagePrompt}</p>
                  </div>
                  <div className="h-px bg-border-dark w-full" />
                  <div>
                    <span className="text-[10px] font-bold uppercase text-text-muted block mb-1">Video Prompt</span>
                    <p className="text-[12px] text-text-secondary line-clamp-2">{shot.videoPrompt}</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}

          <div className="pt-4 space-y-3">
            <Button variant="approve" onClick={handleApprove}>
              Approve shot list & begin image generation
            </Button>
            <Button variant="secondary">
              Edit shot list
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
