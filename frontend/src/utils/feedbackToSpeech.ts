import type { AnalyzeResponse } from '../types'

export function feedbackToSpeech(feedback: AnalyzeResponse): string {
  let text = `Shot score: ${feedback.overall_score} out of 100. ${feedback.focus_tip}.`

  if (feedback.correction) {
    text += ` ${feedback.correction.fix}.`
  }

  return text
}
