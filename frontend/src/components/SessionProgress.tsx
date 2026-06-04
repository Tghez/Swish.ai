import './SessionProgress.css'

interface SessionProgressProps {
  shotNumber: number
}

export function SessionProgress({ shotNumber }: SessionProgressProps) {
  if (shotNumber === 0) return null

  const balls = Array.from({ length: Math.min(shotNumber, 10) }, (_, i) => i)

  return (
    <div className="session-progress">
      <span className="session-label">Session</span>
      <div className="session-balls">
        {balls.map((i) => (
          <span key={i} className="ball" title={`Shot ${i + 1}`}>🏀</span>
        ))}
        {shotNumber > 10 && (
          <span className="session-extra">+{shotNumber - 10}</span>
        )}
      </div>
      <span className="session-count">{shotNumber} shot{shotNumber !== 1 ? 's' : ''}</span>
    </div>
  )
}
