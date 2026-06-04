import type { AnalyzeResponse } from '../types'
import './FeedbackPanel.css'

interface FeedbackPanelProps {
  feedback: AnalyzeResponse | null
  speaking: boolean
}

export function FeedbackPanel({ feedback, speaking }: FeedbackPanelProps) {
  if (!feedback) return null

  const scoreColor =
    feedback.overall_score >= 75
      ? '#22c55e'
      : feedback.overall_score >= 50
        ? '#FF6B00'
        : '#ef4444'

  return (
    <div className="feedback-panel">
      {speaking && (
        <div className="speaking-indicator">
          <span className="speaking-icon">🔊</span>
          Coach is talking…
        </div>
      )}

      <div className="feedback-score-row">
        <div className="feedback-score-label">Shot Score</div>
        <div className="feedback-score-value" style={{ color: scoreColor }}>
          {feedback.overall_score}
        </div>
      </div>

      <div className="score-bar-track">
        <div
          className="score-bar-fill"
          style={{ width: `${feedback.overall_score}%`, background: scoreColor }}
        />
      </div>

      <div className="feedback-tip">
        <span className="tip-icon">💡</span>
        <p>{feedback.focus_tip}</p>
      </div>

      <div className="feedback-positives">
        <h3>What you nailed 🔥</h3>
        <ul>
          {feedback.positives.map((p, i) => (
            <li key={i}>
              <span className="check">✓</span>
              {p}
            </li>
          ))}
        </ul>
      </div>

      {feedback.correction && (
        <div className="feedback-correction">
          <div className="correction-tag">{feedback.correction.area}</div>
          <p className="correction-issue">{feedback.correction.issue}</p>
          <div className="correction-fix">
            <span className="fix-icon">🎯</span>
            <p>{feedback.correction.fix}</p>
          </div>
        </div>
      )}
    </div>
  )
}
