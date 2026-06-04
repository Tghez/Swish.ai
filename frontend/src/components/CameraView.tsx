import { RefObject, useState, useCallback } from 'react'
import type { ShotState, ShotDebugInfo } from '../hooks/useShotDetector'
import './CameraView.css'

interface CameraViewProps {
  videoRef: RefObject<HTMLVideoElement>
  canvasRef: RefObject<HTMLCanvasElement>
  poseDetected: boolean
  shotState: ShotState
  debugInfo: ShotDebugInfo | null
}

const STATE_CONFIG: Record<ShotState, { dot: string; label: string; cls: string }> = {
  IDLE:      { dot: '●', label: 'Ready',              cls: 'state-idle'      },
  PRIMED:    { dot: '●', label: 'Stance detected',    cls: 'state-primed'    },
  RECORDING: { dot: '●', label: 'Recording',          cls: 'state-recording' },
  SELECTING: { dot: '●', label: 'Recording',          cls: 'state-recording' },
  ANALYZING: { dot: '',  label: 'Coach is watching…', cls: 'state-analyzing' },
  SPEAKING:  { dot: '',  label: 'Coach says…',        cls: 'state-speaking'  },
}

// ── small helpers ─────────────────────────────────────────────────────────────

function Tick({ ok }: { ok: boolean }) {
  return <span className={ok ? 'dbg-ok' : 'dbg-fail'}>{ok ? '✓' : '✗'}</span>
}

function Bar({ value, max, warn }: { value: number; max: number; warn?: boolean }) {
  const pct = Math.min(100, (Math.max(0, value) / max) * 100)
  return (
    <div className="dbg-bar-track">
      <div
        className={`dbg-bar-fill ${warn ? 'dbg-bar-warn' : ''}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

// ── main component ────────────────────────────────────────────────────────────

export function CameraView({ videoRef, canvasRef, poseDetected, shotState, debugInfo }: CameraViewProps) {
  const [showDebug, setShowDebug] = useState(false)
  const toggle = useCallback(() => setShowDebug(v => !v), [])

  const cfg = STATE_CONFIG[shotState]
  const d = debugInfo

  return (
    <div className="camera-view">
      <video ref={videoRef} className="camera-video" playsInline muted />
      <canvas ref={canvasRef} className="camera-canvas" />

      {/* pose badge — top left */}
      <div className={`pose-badge ${poseDetected ? 'detected' : 'searching'}`}>
        {poseDetected ? '✓ Pose detected' : '⟳ Looking for you...'}
      </div>

      {/* state badge — top right */}
      <div className={`shot-state-badge ${cfg.cls}`}>
        {shotState === 'ANALYZING' && <span className="state-spinner" />}
        {shotState === 'SPEAKING' && (
          <span className="state-waveform"><span /><span /><span /></span>
        )}
        {cfg.dot && <span className="state-dot">{cfg.dot}</span>}
        {cfg.label}
      </div>

      {/* debug toggle button — bottom left */}
      <button className={`dbg-toggle ${showDebug ? 'dbg-toggle-on' : ''}`} onClick={toggle}>
        DBG
      </button>

      {/* debug overlay — bottom left, above toggle */}
      {showDebug && d && (
        <div className="dbg-panel">
          <div className="dbg-section">
            <div className="dbg-title">STATE</div>
            <div className="dbg-state">{shotState}</div>
          </div>

          <div className="dbg-section">
            <div className="dbg-title">
              PRIMED CONDITIONS
              <span className="dbg-count">
                {primedConditionCount(d)}/3 frames {d.primedCount}/{d.thresholds.primedFramesNeeded}
              </span>
            </div>

            <div className="dbg-row">
              <span className="dbg-label">Elbow 70–110°</span>
              <span className="dbg-val">{d.elbowAngle.toFixed(1)}°</span>
              <Bar
                value={d.elbowAngle - d.thresholds.elbowMin}
                max={d.thresholds.elbowMax - d.thresholds.elbowMin}
                warn={!d.conditions.elbowInRange}
              />
              <Tick ok={d.conditions.elbowInRange} />
            </div>

            <div className="dbg-row">
              <span className="dbg-label">Knee &lt;160°</span>
              <span className="dbg-val">{d.kneeBend.toFixed(1)}°</span>
              <Bar
                value={d.thresholds.kneeMax - d.kneeBend}
                max={d.thresholds.kneeMax}
                warn={!d.conditions.kneeBent}
              />
              <Tick ok={d.conditions.kneeBent} />
            </div>

            <div className="dbg-row">
              <span className="dbg-label">R wrist above shoulder</span>
              <Tick ok={d.conditions.rightWristAbove} />
            </div>

            <div className="dbg-row">
              <span className="dbg-label">L wrist above shoulder</span>
              <Tick ok={d.conditions.leftWristAbove} />
            </div>
          </div>

          <div className="dbg-section">
            <div className="dbg-title">RELEASE TRIGGER</div>
            <div className="dbg-row">
              <span className="dbg-label">Wrist velocity</span>
              <span className="dbg-val">{d.wristVelocity.toFixed(4)}</span>
              <Bar
                value={d.wristVelocity}
                max={d.thresholds.releaseVelocity * 2}
                warn={d.wristVelocity >= d.thresholds.releaseVelocity}
              />
              <span className="dbg-threshold">/{d.thresholds.releaseVelocity}</span>
            </div>
          </div>

          <div className="dbg-section">
            <div className="dbg-title">BUFFERS</div>
            <div className="dbg-row">
              <span className="dbg-label">Pre-buffer</span>
              <span className="dbg-val">{d.preBufferCount}/{d.thresholds.preBufferSize}</span>
              <Bar value={d.preBufferCount} max={d.thresholds.preBufferSize} />
            </div>
            <div className="dbg-row">
              <span className="dbg-label">Recording</span>
              <span className="dbg-val">{d.recordedFrameCount}/{d.thresholds.maxRecordingFrames}</span>
              <Bar value={d.recordedFrameCount} max={d.thresholds.maxRecordingFrames} />
            </div>
          </div>

          <div className="dbg-section">
            <div className="dbg-title">LIVE ANGLES</div>
            <div className="dbg-row"><span className="dbg-label">Elbow</span><span className="dbg-val">{d.elbowAngle.toFixed(1)}°</span></div>
            <div className="dbg-row"><span className="dbg-label">Shoulder elev.</span><span className="dbg-val">{d.shoulderElevation.toFixed(1)}°</span></div>
            <div className="dbg-row"><span className="dbg-label">Knee bend</span><span className="dbg-val">{d.kneeBend.toFixed(1)}°</span></div>
          </div>
        </div>
      )}
    </div>
  )
}

function primedConditionCount(d: ShotDebugInfo): number {
  return [d.conditions.elbowInRange, d.conditions.kneeBent,
          d.conditions.rightWristAbove, d.conditions.leftWristAbove]
    .filter(Boolean).length
}
