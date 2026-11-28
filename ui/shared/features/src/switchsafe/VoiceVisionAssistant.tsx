import { useRouterState } from '@tanstack/react-router'
import {
  Camera,
  ImagePlus,
  Mic,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@nasiko/ui/lib/utils'
import { Button } from '@nasiko/ui/primitives/button'
import { Checkbox } from '@nasiko/ui/primitives/checkbox'
import { Input } from '@nasiko/ui/primitives/input'
import { Label } from '@nasiko/ui/primitives/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@nasiko/ui/primitives/select'
import { useAssistantChat, useVisionAnalyze, useVoiceConfig } from './api'

type AssistantState = 'idle' | 'listening' | 'thinking' | 'speaking'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  imageUrl?: string
}

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((ev: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

export function VoiceVisionAssistant() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { data: voiceConfig } = useVoiceConfig()
  const chatMut = useAssistantChat()
  const visionMut = useVisionAnalyze()

  const [open, setOpen] = useState(false)
  const [state, setState] = useState<AssistantState>('idle')
  const [muted, setMuted] = useState(false)
  const [textInput, setTextInput] = useState('')
  const [selectedVoice, setSelectedVoice] = useState('browser-default')
  const [voiceError, setVoiceError] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Ask me about best models for Python or Rust, GPT vs Claude vs Gemini pricing, SwitchSafe verdicts, or capture/upload a screenshot to analyze.',
    },
  ])

  // Camera & Image state
  const [cameraConsent, setCameraConsent] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  const stopCameraStream = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    setCameraActive(false)
  }

  useEffect(() => {
    return () => {
      stopCameraStream()
      recognitionRef.current?.stop()
    }
  }, [])

  const speak = (text: string) => {
    if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setState('idle')
      return
    }
    try {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      utter.rate = 1.02
      utter.onstart = () => setState('speaking')
      utter.onend = () => setState('idle')
      utter.onerror = () => setState('idle')
      window.speechSynthesis.speak(utter)
    } catch {
      setState('idle')
    }
  }

  const sendQuery = (query: string) => {
    const trimmed = query.trim()
    if (!trimmed && !previewImage) return

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed || 'Analyze this image',
      imageUrl: previewImage ?? undefined,
    }
    setMessages((prev) => [...prev, userMsg])
    setTextInput('')
    setState('thinking')

    if (previewImage) {
      const imgData = previewImage
      setPreviewImage(null)
      visionMut.mutate(
        {
          image_base64: imgData,
          prompt: trimmed || 'Analyze this code, error, or comparison screenshot.',
          consent_granted: true,
        },
        {
          onSuccess: (res) => {
            const replyText = res.available ? res.analysis : `[Vision Unavailable] ${res.analysis}`
            setMessages((prev) => [
              ...prev,
              { id: `a-${Date.now()}`, role: 'assistant', text: replyText },
            ])
            speak(replyText)
          },
          onError: () => {
            const errText = 'Image analysis request failed. Please check backend connectivity.'
            setMessages((prev) => [
              ...prev,
              { id: `a-${Date.now()}`, role: 'assistant', text: errText },
            ])
            setState('idle')
          },
        },
      )
      return
    }

    chatMut.mutate(
      { message: trimmed, current_page: pathname },
      {
        onSuccess: (res) => {
          setMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, role: 'assistant', text: res.reply },
          ])
          speak(res.reply)
        },
        onError: () => {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              text: 'Unable to reach SwitchSafe assistant endpoint right now.',
            },
          ])
          setState('idle')
        },
      },
    )
  }

  const startListening = () => {
    setVoiceError('')
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRec) {
      setVoiceError(
        'Browser SpeechRecognition is not supported in this browser. Use the text input below.',
      )
      return
    }
    try {
      const rec = new SpeechRec()
      rec.lang = 'en-US'
      rec.interimResults = false
      rec.continuous = false
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? ''
        if (transcript) {
          sendQuery(transcript)
        } else {
          setState('idle')
        }
      }
      rec.onerror = (ev) => {
        setVoiceError(`Microphone error: ${ev.error}. You can use text input instead.`)
        setState('idle')
      }
      rec.onend = () => {
        setState((s) => (s === 'listening' ? 'idle' : s))
      }
      recognitionRef.current = rec
      rec.start()
      setState('listening')
    } catch {
      setVoiceError('Could not start microphone recognition.')
      setState('idle')
    }
  }

  const stopVoice = () => {
    recognitionRef.current?.stop()
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setState('idle')
  }

  const startCamera = async () => {
    setCameraError('')
    if (!cameraConsent) {
      setCameraError('Please confirm camera permission consent first.')
      return
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera capture is not supported on this device or browser.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      setCameraActive(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      }, 50)
    } catch {
      setCameraError('Camera permission denied or device unavailable.')
    }
  }

  const capturePhoto = () => {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      setPreviewImage(canvas.toDataURL('image/jpeg', 0.85))
    }
    stopCameraStream()
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewImage(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="fixed right-5 bottom-5 z-50">
      {!open ? (
        <Button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open SwitchSafe Voice & Vision Assistant"
          className="flex h-13 w-13 items-center justify-center rounded-full border border-red-500/40 bg-gradient-to-br from-red-600 to-rose-800 text-white shadow-xl shadow-red-950/60 transition hover:scale-105"
        >
          <Mic className="h-5 w-5" />
        </Button>
      ) : (
        <section
          aria-label="SwitchSafe Voice & Vision Assistant"
          className="flex w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-red-900/50 bg-[#101016]/95 shadow-2xl shadow-black/80 backdrop-blur-xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-red-950/60 to-[#14141d] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  'h-2.5 w-2.5 rounded-full',
                  state === 'listening' && 'animate-ping bg-red-400',
                  state === 'thinking' && 'animate-pulse bg-amber-400',
                  state === 'speaking' && 'animate-pulse bg-emerald-400',
                  state === 'idle' && 'bg-zinc-500',
                )}
              />
              <div>
                <div className="text-xs font-semibold text-white">SwitchSafe Voice & Vision</div>
                <div className="text-[10px] text-zinc-400">
                  {voiceConfig?.elevenlabs_configured && voiceConfig?.agent_id_configured
                    ? 'ElevenLabs ConvAI Connected'
                    : 'Browser Speech · ElevenLabs Demo/Unconfigured'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={muted ? 'Unmute speech' : 'Mute speech'}
                onClick={() => setMuted((m) => !m)}
                className="h-7 w-7 text-zinc-400 hover:text-white"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Restart conversation"
                onClick={() => {
                  stopVoice()
                  setPreviewImage(null)
                  setMessages((m) => m.slice(0, 1))
                }}
                className="h-7 w-7 text-zinc-400 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Close assistant"
                onClick={() => {
                  stopCameraStream()
                  setOpen(false)
                }}
                className="h-7 w-7 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Animated Waveform & Voice Controls */}
          <div className="flex items-center justify-between border-b border-white/10 bg-black/30 px-4 py-2 text-[11px]">
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className={cn(
                    'w-1 rounded-full bg-red-500 transition-all',
                    state === 'idle' ? 'h-1.5 opacity-40' : 'animate-pulse',
                    state === 'listening' && (bar % 2 === 0 ? 'h-4' : 'h-2.5'),
                    state === 'speaking' && (bar % 2 === 0 ? 'h-3.5 bg-emerald-400' : 'h-2 bg-emerald-400'),
                    state === 'thinking' && 'h-2 bg-amber-400',
                  )}
                />
              ))}
              <span className="ml-1.5 font-medium text-zinc-300 capitalize">{state}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {voiceConfig?.voices && voiceConfig.voices.length > 0 ? (
                <Select value={selectedVoice} onValueChange={setSelectedVoice}>
                  <SelectTrigger
                    aria-label="Select voice"
                    className="h-6 w-32 rounded border-white/10 bg-[#16161f] px-2 text-[10px] text-zinc-300"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {voiceConfig.voices.map((v) => (
                      <SelectItem key={v.id} value={v.id} className="text-xs">
                        {v.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              {state === 'listening' || state === 'speaking' ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={stopVoice}
                  className="h-6 gap-1 rounded bg-zinc-800 px-2 text-[10px] text-white hover:bg-zinc-700"
                >
                  <Square className="h-2.5 w-2.5" /> Stop
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={startListening}
                  className="h-6 gap-1 rounded bg-red-600 px-2 text-[10px] text-white hover:bg-red-500"
                >
                  <Mic className="h-2.5 w-2.5" /> Speak
                </Button>
              )}
            </div>
          </div>

          {voiceError ? (
            <div className="border-b border-amber-500/20 bg-amber-950/30 px-3 py-1.5 text-[11px] text-amber-300">
              {voiceError}
            </div>
          ) : null}

          {/* Messages */}
          <div className="max-h-60 space-y-2.5 overflow-y-auto p-3 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  'rounded-xl px-3 py-2 leading-relaxed',
                  m.role === 'user'
                    ? 'ml-8 border border-red-500/30 bg-red-950/30 text-zinc-100'
                    : 'mr-6 border border-white/10 bg-white/5 text-zinc-200',
                )}
              >
                {m.imageUrl ? (
                  <img
                    src={m.imageUrl}
                    alt="Uploaded attachment"
                    className="mb-2 max-h-28 rounded-lg border border-white/10 object-contain"
                  />
                ) : null}
                {m.text}
              </div>
            ))}
          </div>

          {/* Camera & Image Preview */}
          {cameraActive ? (
            <div className="border-t border-white/10 bg-black/50 p-3">
              <video ref={videoRef} autoPlay playsInline className="mb-2 max-h-36 w-full rounded-lg bg-black">
                <track kind="captions" />
              </video>
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={stopCameraStream} className="h-7 text-xs">
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={capturePhoto} className="h-7 bg-red-600 text-xs text-white">
                  Capture Photo
                </Button>
              </div>
            </div>
          ) : null}

          {previewImage ? (
            <div className="flex items-center justify-between border-t border-white/10 bg-black/40 px-3 py-2">
              <div className="flex items-center gap-2">
                <img src={previewImage} alt="Preview" className="h-10 w-10 rounded border border-white/10 object-cover" />
                <span className="text-[11px] text-zinc-300">Image ready to analyze</span>
              </div>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Retake photo"
                  onClick={() => {
                    setPreviewImage(null)
                    void startCamera()
                  }}
                  className="h-7 w-7 text-zinc-400 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Delete image"
                  onClick={() => setPreviewImage(null)}
                  className="h-7 w-7 text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ) : null}

          {/* Camera Permission & Controls */}
          <div className="flex items-center justify-between border-t border-white/10 bg-black/25 px-3 py-1.5 text-[11px]">
            <div className="flex items-center gap-1.5">
              <Checkbox
                id="switchsafe-cam-consent"
                checked={cameraConsent}
                onCheckedChange={(v) => setCameraConsent(Boolean(v))}
              />
              <Label htmlFor="switchsafe-cam-consent" className="cursor-pointer text-[11px] text-zinc-400">
                Allow camera/image
              </Label>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void startCamera()}
                className="h-6 gap-1 px-2 text-[11px] text-zinc-300 hover:text-white"
              >
                <Camera className="h-3 w-3" /> Camera
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => fileInputRef.current?.click()}
                className="h-6 gap-1 px-2 text-[11px] text-zinc-300 hover:text-white"
              >
                <ImagePlus className="h-3 w-3" /> Upload
              </Button>
              <Input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                aria-label="Upload screenshot or photo"
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>
          </div>

          {cameraError ? (
            <div className="bg-red-950/30 px-3 py-1 text-[10px] text-red-300">{cameraError}</div>
          ) : null}

          {/* Text Input Fallback */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendQuery(textInput)
            }}
            className="flex items-center gap-2 border-t border-white/10 bg-[#0d0d12] p-2.5"
          >
            <Input
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Ask SwitchSafe AI or describe screenshot..."
              aria-label="Ask SwitchSafe AI"
              className="h-8 border-white/10 bg-black/50 text-xs text-white placeholder:text-zinc-500"
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              className="h-8 w-8 shrink-0 bg-red-600 text-white hover:bg-red-500"
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </section>
      )}
    </div>
  )
}
