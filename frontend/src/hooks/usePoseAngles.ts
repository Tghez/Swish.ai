import { useMemo } from 'react'
import type { Angles } from '../types'

function angle3(a: PoseLandmark, b: PoseLandmark, c: PoseLandmark): number {
  const ba = { x: a.x - b.x, y: a.y - b.y }
  const bc = { x: c.x - b.x, y: c.y - b.y }
  const dot = ba.x * bc.x + ba.y * bc.y
  const magBa = Math.sqrt(ba.x ** 2 + ba.y ** 2)
  const magBc = Math.sqrt(bc.x ** 2 + bc.y ** 2)
  if (magBa === 0 || magBc === 0) return 0
  const cosAngle = Math.max(-1, Math.min(1, dot / (magBa * magBc)))
  return (Math.acos(cosAngle) * 180) / Math.PI
}

function vectorAngleFromVertical(a: PoseLandmark, b: PoseLandmark): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const angleRad = Math.atan2(Math.abs(dx), Math.abs(dy))
  return (angleRad * 180) / Math.PI
}

export function usePoseAngles(landmarks: PoseLandmark[] | null): Angles | null {
  return useMemo(() => {
    if (!landmarks || landmarks.length < 29) return null

    const rightShoulder = landmarks[12]
    const rightElbow = landmarks[14]
    const rightWrist = landmarks[16]
    const rightHip = landmarks[24]
    const rightKnee = landmarks[26]
    const rightAnkle = landmarks[28]

    const elbow_angle = angle3(rightShoulder, rightElbow, rightWrist)
    const shoulder_elevation = 90 - vectorAngleFromVertical(rightShoulder, rightElbow)
    const knee_bend = angle3(rightHip, rightKnee, rightAnkle)

    const wristAboveElbow = rightElbow.y - rightWrist.y
    const upperArmLength = Math.sqrt(
      (rightElbow.x - rightShoulder.x) ** 2 + (rightElbow.y - rightShoulder.y) ** 2
    )
    const wrist_follow_through =
      upperArmLength > 0 ? Math.max(0, wristAboveElbow) / upperArmLength : 0

    const body_lean = vectorAngleFromVertical(rightShoulder, rightHip)

    return {
      elbow_angle: Math.round(elbow_angle * 10) / 10,
      shoulder_elevation: Math.round(shoulder_elevation * 10) / 10,
      knee_bend: Math.round(knee_bend * 10) / 10,
      wrist_follow_through: Math.round(wrist_follow_through * 100) / 100,
      body_lean: Math.round(body_lean * 10) / 10,
    }
  }, [landmarks])
}
