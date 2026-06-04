import { useState, useCallback, useEffect } from 'react'
import { CameraView } from './components/CameraView'
import { FeedbackPanel } from './components/FeedbackPanel'
import { SessionProgress } from './components/SessionProgress'
import { useMediaPipe } from './hooks/useMediaPipe'
import { useShotDetector } from './hooks/useShotDetector'
import { createSession } from './api/client'
import type { AnalyzeResponse } from './types'
import './styles/globals.css'

export default function App() {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [shotNumber, setShotNumber] = useState(0)
  const [previousTips, setPreviousTips] = useState<string[]>([])

  // Camera is always live — the detector manages its own freeze logic via stateRef
  const { videoRef, canvasRef, landmarks, poseDetected } = useMediaPipe({ frozen: false })

  useEffect(() => {
    createSession().then(setSessionId).catch(console.error)
  }, [])

  const handleShotComplete = useCallback((result: AnalyzeResponse, nextShot: number) => {
    setShotNumber(nextShot)
    if (result.correction) {
      setPreviousTips((prev) => [...prev, result.correction!.fix])
    }
  }, [])

  const { state, lastFeedback, debugInfo } = useShotDetector({
    landmarks,
    sessionId,
    shotNumber,
    previousTips,
    onShotComplete: handleShotComplete,
  })

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-logo">🏀</div>
        <div>
          <h1 className="app-title">Swish<span>AI</span></h1>
          <p className="app-subtitle">Your AI Basketball Coach</p>
        </div>
        <div className="app-header-right">
          <SessionProgress shotNumber={shotNumber} />
        </div>
      </header>

      <main className="app-main">
        <div className="camera-column">
          <CameraView
            videoRef={videoRef}
            canvasRef={canvasRef}
            poseDetected={poseDetected}
            shotState={state}
            debugInfo={debugInfo}
          />

          {!poseDetected && state === 'IDLE' && (
            <div className="hint-text">
              Stand back so your full body is visible
            </div>
          )}
        </div>

        <div className="sidebar">
          <FeedbackPanel
            feedback={lastFeedback}
            speaking={state === 'SPEAKING'}
          />

          {!lastFeedback && (
            <div className="empty-state">
              <div className="empty-icon">👟</div>
              <p>Get into your shooting stance — the coach is watching!</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
