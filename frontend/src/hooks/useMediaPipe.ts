import { useEffect, useRef, useState } from 'react'

const ORANGE = '#FF6B00'
const ORANGE_DIM = 'rgba(255,107,0,0.4)'

interface UseMediaPipeOptions {
  frozen: boolean
}

export function useMediaPipe({ frozen }: UseMediaPipeOptions) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cameraRef = useRef<Camera | null>(null)
  const poseRef = useRef<Pose | null>(null)
  const frozenRef = useRef(frozen)

  const [landmarks, setLandmarks] = useState<PoseLandmark[] | null>(null)
  const [poseDetected, setPoseDetected] = useState(false)

  useEffect(() => {
    frozenRef.current = frozen
  }, [frozen])

  useEffect(() => {
    const pose = new Pose({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
    })

    pose.setOptions({
      modelComplexity: 1,
      smoothLandmarks: true,
      enableSegmentation: false,
      smoothSegmentation: false,
      minDetectionConfidence: 0.6,
      minTrackingConfidence: 0.6,
    })

    pose.onResults((results: PoseResults) => {
      if (frozenRef.current) return

      const canvas = canvasRef.current
      const video = videoRef.current
      if (!canvas || !video) return

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      canvas.width = video.videoWidth || canvas.offsetWidth
      canvas.height = video.videoHeight || canvas.offsetHeight

      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height)

      if (results.poseLandmarks) {
        drawConnectors(ctx, results.poseLandmarks, POSE_CONNECTIONS, {
          color: ORANGE_DIM,
          lineWidth: 3,
        })
        drawLandmarks(ctx, results.poseLandmarks, {
          color: ORANGE,
          lineWidth: 2,
          radius: 5,
        })
        setLandmarks(results.poseLandmarks)
        setPoseDetected(true)
      } else {
        setLandmarks(null)
        setPoseDetected(false)
      }
    })

    poseRef.current = pose

    if (videoRef.current) {
      const camera = new Camera(videoRef.current, {
        onFrame: async () => {
          if (frozenRef.current) return
          if (videoRef.current && poseRef.current) {
            await poseRef.current.send({ image: videoRef.current })
          }
        },
        width: 1280,
        height: 720,
      })
      camera.start()
      cameraRef.current = camera
    }

    return () => {
      cameraRef.current?.stop()
      poseRef.current?.close()
    }
  }, [])

  return { videoRef, canvasRef, landmarks, poseDetected }
}
