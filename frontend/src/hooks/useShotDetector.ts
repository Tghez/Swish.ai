import { useCallback, useEffect, useRef, useState } from 'react'
import { analyzeShot } from '../api/client'
import { useSpeech } from './useSpeech'
import type { Angles, AnalyzeResponse } from '../types'

export type ShotState = 'IDLE' | 'PRIMED' | 'RECORDING' | 'SELECTING' | 'ANALYZING' | 'SPEAKING'

export interface ShotDebugInfo {
  elbowAngle: number
  kneeBend: number
  shoulderElevation: number
  wristVelocity: number
  conditions: {
    elbowInRange: boolean   // 70 ≤ elbow ≤ 110
    kneeBent: boolean       // knee_bend < 160
    rightWristAbove: boolean
    leftWristAbove: boolean
  }
  primedCount: number
  recordedFrameCount: number
  preBufferCount: number
  thresholds: {
    elbowMin: number
    elbowMax: number
    kneeMax: number
    releaseVelocity: number
    primedFramesNeeded: number
    maxRecordingFrames: number
    preBufferSize: number
  }
}

interface FrameSnapshot {
  angles: Angles
  wristY: number
  wristVelocity: number
}

const PRE_BUFFER_SIZE = 15
const MAX_RECORDING_FRAMES = 45
const PRIMED_FRAMES_NEEDED = 3
const RELEASE_VELOCITY_THRESHOLD = 0.03

// ─── angle math (mirrors usePoseAngles, without the hook wrapper) ────────────

function angle3(a: PoseLandmark, b: PoseLandmark, c: PoseLandmark): number {
  const ba = { x: a.x - b.x, y: a.y - b.y }
  const bc = { x: c.x - b.x, y: c.y - b.y }
  const dot = ba.x * bc.x + ba.y * bc.y
  const mag = Math.sqrt(ba.x ** 2 + ba.y ** 2) * Math.sqrt(bc.x ** 2 + bc.y ** 2)
  if (mag === 0) return 0
  return (Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180) / Math.PI
}

function verticalAngle(a: PoseLandmark, b: PoseLandmark): number {
  return (Math.atan2(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 180) / Math.PI
}

function computeAngles(lm: PoseLandmark[]): Angles {
  const rS = lm[12], rE = lm[14], rW = lm[16]
  const rH = lm[24], rK = lm[26], rA = lm[28]
  const elbow_angle = angle3(rS, rE, rW)
  const shoulder_elevation = 90 - verticalAngle(rS, rE)
  const knee_bend = angle3(rH, rK, rA)
  const wristAboveElbow = rE.y - rW.y
  const upperArmLen = Math.hypot(rE.x - rS.x, rE.y - rS.y)
  const wrist_follow_through = upperArmLen > 0 ? Math.max(0, wristAboveElbow) / upperArmLen : 0
  const body_lean = verticalAngle(rS, rH)
  return {
    elbow_angle: Math.round(elbow_angle * 10) / 10,
    shoulder_elevation: Math.round(shoulder_elevation * 10) / 10,
    knee_bend: Math.round(knee_bend * 10) / 10,
    wrist_follow_through: Math.round(wrist_follow_through * 100) / 100,
    body_lean: Math.round(body_lean * 10) / 10,
  }
}

// ─── hook ────────────────────────────────────────────────────────────────────

interface Options {
  landmarks: PoseLandmark[] | null
  sessionId: string | null
  shotNumber: number
  previousTips: string[]
  onShotComplete: (result: AnalyzeResponse, nextShot: number) => void
}

export function useShotDetector({
  landmarks,
  sessionId,
  shotNumber,
  previousTips,
  onShotComplete,
}: Options) {
  const [state, setState] = useState<ShotState>('IDLE')
  const [currentAngles, setCurrentAngles] = useState<Angles | null>(null)
  const [lastFeedback, setLastFeedback] = useState<AnalyzeResponse | null>(null)
  const [debugInfo, setDebugInfo] = useState<ShotDebugInfo | null>(null)

  // Authoritative state ref — read synchronously inside the frame effect
  const stateRef = useRef<ShotState>('IDLE')

  // Rolling buffers
  const preBufferRef = useRef<FrameSnapshot[]>([])
  const recordedRef = useRef<FrameSnapshot[]>([])
  const primedCountRef = useRef(0)
  const prevWristYRef = useRef<number | null>(null)

  // Keep mutable props current without re-running the frame effect
  const sessionIdRef = useRef(sessionId)
  const shotNumberRef = useRef(shotNumber)
  const tipsRef = useRef(previousTips)
  const onCompleteRef = useRef(onShotComplete)
  useEffect(() => { sessionIdRef.current = sessionId }, [sessionId])
  useEffect(() => { shotNumberRef.current = shotNumber }, [shotNumber])
  useEffect(() => { tipsRef.current = previousTips }, [previousTips])
  useEffect(() => { onCompleteRef.current = onShotComplete }, [onShotComplete])

  const { speak } = useSpeech()

  const transition = useCallback((s: ShotState) => {
    stateRef.current = s
    setState(s)
  }, [])

  const resetBuffers = useCallback(() => {
    preBufferRef.current = []
    recordedRef.current = []
    primedCountRef.current = 0
    prevWristYRef.current = null
  }, [])

  const runAnalysis = useCallback(async (frames: Angles[]) => {
    const sid = sessionIdRef.current
    if (!sid) { transition('IDLE'); return }

    const nextShot = shotNumberRef.current + 1
    try {
      const result = await analyzeShot({
        session_id: sid,
        shot_number: nextShot,
        angles: frames,
        previous_tips: tipsRef.current,
      })

      setLastFeedback(result)
      onCompleteRef.current(result, nextShot)
      transition('SPEAKING')

      const text = [
        `Shot score: ${result.overall_score} out of 100.`,
        result.focus_tip + '.',
        result.correction ? result.correction.fix + '.' : '',
      ].filter(Boolean).join(' ')

      speak(text, () => {
        transition('IDLE')
        resetBuffers()
      })
    } catch (err) {
      console.error('Shot analysis failed:', err)
      transition('IDLE')
      resetBuffers()
    }
  }, [transition, resetBuffers, speak])

  // ─── main frame effect ────────────────────────────────────────────────────

  useEffect(() => {
    if (!landmarks || landmarks.length < 29) return
    // Suspend processing while waiting for API or speaking
    if (stateRef.current === 'ANALYZING' || stateRef.current === 'SPEAKING') return

    const angles = computeAngles(landmarks)
    setCurrentAngles(angles)

    const rW = landmarks[16], lW = landmarks[15]
    const rS = landmarks[12], lS = landmarks[11]
    const currentWristY = rW.y
    const wristVelocity =
      prevWristYRef.current !== null ? prevWristYRef.current - currentWristY : 0
    prevWristYRef.current = currentWristY

    const frame: FrameSnapshot = { angles, wristY: currentWristY, wristVelocity }

    // Always maintain rolling pre-trigger buffer
    preBufferRef.current.push(frame)
    if (preBufferRef.current.length > PRE_BUFFER_SIZE) preBufferRef.current.shift()

    // Primed condition: elbow bent, knees loaded, both wrists above shoulders
    const elbowInRange = angles.elbow_angle >= 70 && angles.elbow_angle <= 110
    const kneeBent = angles.knee_bend < 160
    const rightWristAbove = rW.y < rS.y
    const leftWristAbove = lW.y < lS.y
    const primed = elbowInRange && kneeBent && rightWristAbove && leftWristAbove

    setDebugInfo({
      elbowAngle: angles.elbow_angle,
      kneeBend: angles.knee_bend,
      shoulderElevation: angles.shoulder_elevation,
      wristVelocity,
      conditions: { elbowInRange, kneeBent, rightWristAbove, leftWristAbove },
      primedCount: primedCountRef.current,
      recordedFrameCount: recordedRef.current.length,
      preBufferCount: preBufferRef.current.length,
      thresholds: {
        elbowMin: 70,
        elbowMax: 110,
        kneeMax: 160,
        releaseVelocity: RELEASE_VELOCITY_THRESHOLD,
        primedFramesNeeded: PRIMED_FRAMES_NEEDED,
        maxRecordingFrames: MAX_RECORDING_FRAMES,
        preBufferSize: PRE_BUFFER_SIZE,
      },
    })

    switch (stateRef.current) {
      case 'IDLE': {
        if (primed) {
          primedCountRef.current++
          if (primedCountRef.current >= PRIMED_FRAMES_NEEDED) {
            primedCountRef.current = 0
            recordedRef.current = []
            transition('PRIMED')
          }
        } else {
          primedCountRef.current = 0
        }
        break
      }

      case 'PRIMED': {
        // Start recording immediately on next frame
        recordedRef.current.push(frame)
        transition('RECORDING')
        break
      }

      case 'RECORDING': {
        recordedRef.current.push(frame)
        const released = wristVelocity > RELEASE_VELOCITY_THRESHOLD
        const capped = recordedRef.current.length >= MAX_RECORDING_FRAMES

        if (released || capped) {
          transition('SELECTING')

          const pre = preBufferRef.current
          const rec = recordedRef.current
          const all = [...pre, ...rec]

          // 1. Setup — first pre-buffer frame
          const setup = (pre[0] ?? rec[0]).angles

          // 2. Load — peak elbow angle across all frames
          const load = all.reduce((best, f) =>
            f.angles.elbow_angle > best.angles.elbow_angle ? f : best
          ).angles

          // 3. Release — highest wrist velocity in recorded frames
          const release = rec.reduce((best, f) =>
            f.wristVelocity > best.wristVelocity ? f : best
          ).angles

          // 4. Follow-through — last recorded frame
          const followThrough = rec[rec.length - 1].angles

          transition('ANALYZING')
          runAnalysis([setup, load, release, followThrough])
        }
        break
      }

      // SELECTING is a synchronous pass-through — no frame logic needed
      case 'SELECTING':
        break
    }
  }, [landmarks, transition, runAnalysis])

  return { state, currentAngles, lastFeedback, debugInfo }
}
