interface PoseLandmark {
  x: number
  y: number
  z: number
  visibility?: number
}

interface PoseResults {
  poseLandmarks: PoseLandmark[] | null | undefined
  image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement
}

declare class Pose {
  constructor(config: { locateFile: (file: string) => string })
  setOptions(options: {
    modelComplexity?: number
    smoothLandmarks?: boolean
    enableSegmentation?: boolean
    smoothSegmentation?: boolean
    minDetectionConfidence?: number
    minTrackingConfidence?: number
  }): void
  onResults(callback: (results: PoseResults) => void): void
  send(inputs: { image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement }): Promise<void>
  close(): void
}

declare class Camera {
  constructor(
    videoElement: HTMLVideoElement,
    options: { onFrame: () => Promise<void>; width: number; height: number }
  )
  start(): void
  stop(): void
}

declare const POSE_CONNECTIONS: [number, number][]

declare function drawConnectors(
  ctx: CanvasRenderingContext2D,
  landmarks: PoseLandmark[],
  connections: [number, number][],
  style?: { color?: string; lineWidth?: number }
): void

declare function drawLandmarks(
  ctx: CanvasRenderingContext2D,
  landmarks: PoseLandmark[],
  style?: { color?: string; lineWidth?: number; radius?: number }
): void
