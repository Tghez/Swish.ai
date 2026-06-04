import { useCallback, useEffect, useRef, useState } from 'react'

const VOICE_PRIORITY = [
  'Microsoft Jenny Online (Natural) - English (United States)',
  'Microsoft Aria Online (Natural) - English (United States)',
  'Microsoft Guy Online (Natural) - English (United States)',
  'Microsoft Ana Online (Natural) - English (United States)',
  'Google US English',
  'Google UK English Female',
  'Google UK English Male',
]

function pickBestVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  for (const name of VOICE_PRIORITY) {
    const match = voices.find((v) => v.name === name)
    if (match) return match
  }
  const onlineEnUS = voices.find((v) => v.lang === 'en-US' && !v.localService)
  if (onlineEnUS) return onlineEnUS
  return voices.find((v) => v.lang.startsWith('en')) ?? null
}

export function useSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null)

  useEffect(() => {
    const load = () => {
      const voices = window.speechSynthesis.getVoices()
      if (voices.length) voiceRef.current = pickBestVoice(voices)
    }
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load)
  }, [])

  const speak = useCallback((text: string, onEnd?: () => void) => {
    if (!window.speechSynthesis) {
      onEnd?.()
      return
    }

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    if (voiceRef.current) utterance.voice = voiceRef.current
    utterance.rate = 0.93
    utterance.pitch = 1.0
    utterance.volume = 1.0

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => {
      setIsSpeaking(false)
      onEnd?.()
    }
    utterance.onerror = () => {
      setIsSpeaking(false)
      onEnd?.()
    }

    window.speechSynthesis.speak(utterance)
  }, [])

  const cancel = useCallback(() => {
    if (window.speechSynthesis) window.speechSynthesis.cancel()
    setIsSpeaking(false)
  }, [])

  useEffect(() => {
    return () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel()
    }
  }, [])

  return { speak, cancel, isSpeaking }
}
