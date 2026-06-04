import './AnalyzeButton.css'

interface AnalyzeButtonProps {
  poseDetected: boolean
  loading: boolean
  frozen: boolean
  countdown: number | null
  onAnalyze: () => void
  onReset: () => void
}

export function AnalyzeButton({
  poseDetected,
  loading,
  frozen,
  countdown,
  onAnalyze,
  onReset,
}: AnalyzeButtonProps) {
  if (frozen && !loading) {
    return (
      <button className="analyze-btn reset-btn" onClick={onReset}>
        🔄 New Shot
      </button>
    )
  }

  if (loading) {
    return (
      <button className="analyze-btn loading-btn" disabled>
        <span className="spinner" />
        Coach is watching your shot...
      </button>
    )
  }

  if (countdown !== null) {
    return (
      <button className="analyze-btn countdown-btn" disabled>
        <span className="countdown-number">{countdown}</span>
        Get ready…
      </button>
    )
  }

  return (
    <button
      className="analyze-btn primary-btn"
      disabled={!poseDetected}
      onClick={onAnalyze}
    >
      🏀 Analyze My Shot!
    </button>
  )
}
