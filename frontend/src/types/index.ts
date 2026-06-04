export interface Angles {
  elbow_angle: number
  shoulder_elevation: number
  knee_bend: number
  wrist_follow_through: number
  body_lean: number
}

export interface AnalyzeRequest {
  session_id: string
  shot_number: number
  angles: Angles[]
  previous_tips: string[]
}

export interface Correction {
  area: string
  issue: string
  fix: string
}

export interface AnalyzeResponse {
  overall_score: number
  focus_tip: string
  positives: string[]
  correction: Correction | null
}

export interface SessionShot {
  shot_number: number
  overall_score: number
  focus_tip: string
  positives: string[]
  correction: Correction | null
}

export type AppState = 'idle' | 'pose_detected' | 'loading' | 'feedback'
