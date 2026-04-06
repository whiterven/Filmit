"use client"

import { useState } from "react"
import { BottomSheet } from "@/components/ui/bottom-sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Chip } from "@/components/ui/chip"
import { useAuth } from "@/components/auth-provider"
import { db } from "@/lib/firebase"
import { doc, setDoc, serverTimestamp } from "firebase/firestore"
import { v4 as uuidv4 } from "uuid"
import { toast } from "sonner"
import { Upload, FileText, Loader2 } from "lucide-react"
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`

interface NewProjectSheetProps {
  isOpen: boolean
  onClose: () => void
}

const PROJECT_TYPES = ["Short Film", "Animation", "Music Video", "Commercial", "Documentary", "Other"]

export function NewProjectSheet({ isOpen, onClose }: NewProjectSheetProps) {
  const { user } = useAuth()
  const [step, setStep] = useState<1 | 2>(1)
  const [title, setTitle] = useState("")
  const [type, setType] = useState("Short Film")
  const [description, setDescription] = useState("")
  const [scriptText, setScriptText] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)

  const handleNext = () => {
    if (!title.trim()) {
      toast.error("Please enter a project title")
      return
    }
    setStep(2)
  }

  const handleCreateProject = async () => {
    if (!user) return
    if (!scriptText.trim() && !file) {
      toast.error("Please provide a script or upload a document")
      return
    }

    setLoading(true)
    try {
      const projectId = uuidv4()
      let finalScriptText = scriptText

      if (file) {
        if (file.name.toLowerCase().endsWith('.pdf')) {
          const arrayBuffer = await file.arrayBuffer()
          const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
          const pdf = await loadingTask.promise
          let fullText = ''
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i)
            const textContent = await page.getTextContent()
            const pageText = textContent.items.map((item: any) => item.str).join(' ')
            fullText += pageText + '\n'
          }
          finalScriptText = fullText
        } else {
          finalScriptText = await file.text()
        }
      }

      const projectData: any = {
        id: projectId,
        ownerId: user.uid,
        title,
        type,
        status: "In Production",
        currentStage: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        settings: {
          imageBatchSize: 1,
          defaultImageModel: "gemini-3.1-flash-image-preview",
          defaultVideoModel: "veo-3.1-fast-generate-preview",
          promptLanguage: "English"
        }
      }

      if (description.trim()) {
        projectData.description = description.trim()
      }
      
      if (finalScriptText.trim()) {
        projectData.scriptText = finalScriptText.trim()
      }

      await setDoc(doc(db, "projects", projectId), projectData)

      toast.success("Project created successfully")
      onClose()
      // Reset state
      setTimeout(() => {
        setStep(1)
        setTitle("")
        setDescription("")
        setScriptText("")
        setFile(null)
        // Redirect to project workspace
        window.location.href = `/project/${projectId}`
      }, 300)

    } catch (error: any) {
      console.error("Project creation error:", error)
      toast.error(error.message || "Failed to create project")
    } finally {
      setLoading(false)
    }
  }

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} className="h-[85vh]">
      <div className="flex h-full flex-col">
        <div className="mb-6">
          <h2 className="text-[20px] font-bold text-text-primary">
            {step === 1 ? "New Project" : "Load Your Script"}
          </h2>
          <p className="text-[14px] text-text-secondary">
            {step === 1 ? "Set up your production details." : "Provide the source material for your film."}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto pb-6">
          {step === 1 ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[12px] font-medium text-text-secondary">Project Title</label>
                <Input 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)} 
                  placeholder="e.g., The Neon Horizon" 
                  autoFocus
                />
              </div>

              <div className="space-y-3">
                <label className="text-[12px] font-medium text-text-secondary">Project Type</label>
                <div className="flex flex-wrap gap-2">
                  {PROJECT_TYPES.map(t => (
                    <Chip 
                      key={t} 
                      selected={type === t} 
                      onClick={() => setType(t)}
                    >
                      {t}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[12px] font-medium text-text-secondary">Description (Optional)</label>
                <textarea
                  className="w-full rounded-[10px] border border-border-dark bg-cinema-black p-3 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-director-orange"
                  rows={3}
                  maxLength={150}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="A brief logline..."
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div 
                className="relative flex cursor-pointer flex-col items-center justify-center rounded-[14px] border-2 border-dashed border-border-dark bg-deep-surface p-6 transition-colors hover:border-director-orange/50 hover:bg-raised-surface"
              >
                <input 
                  type="file" 
                  accept=".pdf,.txt,.md" 
                  className="absolute inset-0 cursor-pointer opacity-0"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      setFile(e.target.files[0])
                      setScriptText("")
                    }
                  }}
                />
                <Upload className="mb-3 h-8 w-8 text-director-orange" />
                <h3 className="mb-1 text-[15px] font-semibold text-text-primary">Upload Document</h3>
                <p className="text-center text-[12px] text-text-secondary">
                  {file ? file.name : "Accepts PDF, TXT, MD files"}
                </p>
              </div>

              <div className="flex items-center gap-4 py-2">
                <div className="h-px flex-1 bg-border-dark" />
                <span className="text-[12px] font-medium text-text-muted uppercase tracking-wider">Or</span>
                <div className="h-px flex-1 bg-border-dark" />
              </div>

              <div className="space-y-2">
                <label className="flex items-center text-[14px] font-medium text-text-primary">
                  <FileText className="mr-2 h-4 w-4 text-slate-blue" />
                  Type or Paste Script
                </label>
                <textarea
                  className="w-full rounded-[10px] border border-border-dark bg-cinema-black p-3 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-director-orange"
                  rows={6}
                  value={scriptText}
                  onChange={(e) => {
                    setScriptText(e.target.value)
                    setFile(null)
                  }}
                  placeholder="INT. COFFEE SHOP - DAY&#10;&#10;A neon sign flickers outside. SARAH (30s) sits at a corner table..."
                />
              </div>
            </div>
          )}
        </div>

        <div className="mt-auto pt-4 flex gap-3">
          {step === 2 && (
            <Button variant="secondary" onClick={() => setStep(1)} className="w-1/3">
              Back
            </Button>
          )}
          <Button 
            onClick={step === 1 ? handleNext : handleCreateProject} 
            className={step === 2 ? "w-2/3" : "w-full"}
            disabled={loading}
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : step === 1 ? "Next" : "Create project"}
          </Button>
        </div>
      </div>
    </BottomSheet>
  )
}
