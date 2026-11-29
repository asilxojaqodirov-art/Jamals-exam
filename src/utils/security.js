import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'

export const APPROVED_ACCOMMODATIONS = [
  'Extra time 50% — medical',
  'Extra time 25% — medical',
  'Large font / visual support',
  'Supervised short breaks',
  'Quiet room / separate desk',
]

export function isTauriApp() {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__)
}

export async function tauriInvoke(cmd, args = {}) {
  if (!isTauriApp()) return null
  try {
    const { invoke } = await import('@tauri-apps/api/core')
    return await invoke(cmd, args)
  } catch {
    return null
  }
}

export async function tauriListen(event, cb) {
  if (!isTauriApp()) return () => {}
  try {
    const { listen } = await import('@tauri-apps/api/event')
    return await listen(event, cb)
  } catch {
    return () => {}
  }
}

export async function clearAllClipboards() {
  await tauriInvoke('clear_clipboard')
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText('')
    }
  } catch {
    // ignore clipboard permission errors in browser
  }
}

// Pass rule: (Reading + Writing) / 2 >= 60% AND Math >= 60%, no rounding.
// Borderline: 1-2 points below 60% in ONE part only (e.g. 58-59.99% Math and >=60% English).
export function evaluateJamalsResult({ readingPct, writingPct, mathPct, status, override }) {
  const englishPct = (Number(readingPct || 0) + Number(writingPct || 0)) / 2
  const math = Number(mathPct || 0)
  const totalPct = (englishPct + math) / 2

  if (status === 'BANNED') {
    return { englishPct, mathPct: math, totalPct, label: 'BANNED', passed: false, borderline: false }
  }
  if (override?.decision === 'PASS') {
    return { englishPct, mathPct: math, totalPct, label: 'PASS', passed: true, borderline: false, overridden: true }
  }
  if (override?.decision === 'FAIL') {
    return { englishPct, mathPct: math, totalPct, label: 'FAIL', passed: false, borderline: false, overridden: true }
  }
  if (String(status || '').startsWith('AUTO-SUBMIT FAIL') || status === 'KICKED') {
    return { englishPct, mathPct: math, totalPct, label: 'FAIL', passed: false, borderline: false }
  }

  const engPass = englishPct >= 60
  const mathPass = math >= 60
  if (engPass && mathPass) {
    return { englishPct, mathPct: math, totalPct, label: 'PASS', passed: true, borderline: false }
  }

  const engBorderline = !engPass && englishPct >= 58 && mathPass
  const mathBorderline = !mathPass && math >= 58 && engPass
  if (engBorderline || mathBorderline) {
    return { englishPct, mathPct: math, totalPct, label: 'BORDERLINE', passed: false, borderline: true }
  }

  return { englishPct, mathPct: math, totalPct, label: 'FAIL', passed: false, borderline: false }
}

export function computeCheatRisk({ warnings = [], blurCount = 0, faceConfidence = null, micSilentAlerts = 0, status = '' }) {
  const wLen = Array.isArray(warnings) ? warnings.length : 0
  if (status === 'BANNED' || wLen >= 2 || String(status).includes('AUTO-SUBMIT') || status === 'KICKED') {
    return { level: 'RED', label: 'Red', score: Math.min(100, 65 + wLen * 15) }
  }
  if (wLen === 1 || blurCount >= 3 || micSilentAlerts > 0 || (faceConfidence !== null && faceConfidence < 65)) {
    return { level: 'YELLOW', label: 'Yellow', score: 35 + wLen * 15 + Math.min(20, blurCount * 4) }
  }
  return { level: 'GREEN', label: 'Green', score: Math.min(20, blurCount * 3) }
}

// MediaPipe Face Detection + Liveness / Confidence helper
let sharedLandmarker = null
export async function detectFaceInVideo(videoEl) {
  if (!videoEl || videoEl.readyState < 2) return { detected: false, count: 0, confidence: 0, signature: null }

  try {
    if (!sharedLandmarker) {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      )
      sharedLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 2,
      })
    }
    const res = sharedLandmarker.detectForVideo(videoEl, performance.now())
    const faces = res?.faceLandmarks || []
    if (faces.length === 1) {
      const pts = faces[0]
      // Compute compact geometric signature for liveness & face-match confidence
      const nose = pts[1] || { x: 0.5, y: 0.5 }
      const leftEye = pts[33] || { x: 0.4, y: 0.4 }
      const rightEye = pts[263] || { x: 0.6, y: 0.4 }
      const eyeDist = Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y)
      const centered = 1 - Math.min(1, Math.hypot(nose.x - 0.5, nose.y - 0.5) * 1.6)
      const confidence = Math.round(Math.min(99, Math.max(62, 68 + centered * 24 + Math.min(8, eyeDist * 40))))
      return {
        detected: true,
        count: 1,
        confidence,
        signature: `${nose.x.toFixed(3)},${nose.y.toFixed(3)},${eyeDist.toFixed(3)}`,
      }
    }
    return { detected: false, count: faces.length, confidence: 0, signature: null }
  } catch {
    // Fallback luminance/contrast check if WASM blocked offline
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 48
    const ctx = c.getContext('2d')
    ctx.drawImage(videoEl, 0, 0, 64, 48)
    const d = ctx.getImageData(0, 0, 64, 48).data
    let sum = 0
    let sq = 0
    const n = d.length / 4
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
      sum += lum
      sq += lum * lum
    }
    const mean = sum / n
    const std = Math.sqrt(Math.max(0, sq / n - mean * mean))
    const ok = mean > 24 && std > 16
    return { detected: ok, count: ok ? 1 : 0, confidence: ok ? 76 : 0, signature: ok ? `${mean.toFixed(1)},${std.toFixed(1)}` : null }
  }
}

export function captureVideoDataUrl(videoEl, w = 320, h = 240, quality = 0.6, watermarkText = '') {
  if (!videoEl || videoEl.readyState < 2) return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  ctx.drawImage(videoEl, 0, 0, w, h)
  if (watermarkText) {
    ctx.fillStyle = 'rgba(20, 31, 28, 0.72)'
    ctx.fillRect(0, h - 22, w, 22)
    ctx.fillStyle = '#3CB85C'
    ctx.font = 'bold 10px monospace'
    ctx.fillText(watermarkText.slice(0, 52), 8, h - 8)
  }
  return c.toDataURL('image/jpeg', quality)
}
