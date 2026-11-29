import { Room, RoomEvent, Track, VideoPresets } from 'livekit-client'

// LiveKit SFU publisher for Student (720p60 adaptive -> 30fps -> 480p, Opus echo-cancelled mic, screen share)
// Falls back cleanly to Supabase Realtime WebRTC mesh if no LiveKit SFU URL/token is configured yet.
export async function connectStudentLiveKit({ url, token, camStream, micStream, screenStream, onStatus }) {
  if (!url || !token) return null
  const room = new Room({
    adaptiveStream: true,
    dynacast: true,
    videoCaptureDefaults: {
      resolution: VideoPresets.h720.resolution,
      frameRate: 60,
    },
    publishDefaults: {
      simulcast: true,
      videoEncoding: VideoPresets.h720.encoding,
      audioPreset: { maxBitrate: 32000 },
    },
  })

  room.on(RoomEvent.Connected, () => onStatus?.('livekit'))
  room.on(RoomEvent.Disconnected, () => onStatus?.('disconnected'))

  await room.connect(url, token)

  const camTrack = camStream?.getVideoTracks?.()[0]
  const micTrack = micStream?.getAudioTracks?.()[0]
  const scrTrack = screenStream?.getVideoTracks?.()[0]

  if (camTrack) {
    await room.localParticipant.publishTrack(camTrack, { source: Track.Source.Camera, name: 'camera' }).catch(() => {})
  }
  if (micTrack) {
    await room.localParticipant.publishTrack(micTrack, { source: Track.Source.Microphone, name: 'microphone' }).catch(() => {})
  }
  if (scrTrack) {
    await room.localParticipant.publishTrack(scrTrack, { source: Track.Source.ScreenShare, name: 'screen' }).catch(() => {})
  }

  return room
}

// LiveKit SFU subscriber for Admin (subscribes to all student cam/mic/screen tracks in room exam-<GROUP>)
export async function connectAdminLiveKit({ url, token, onTrack, onDisconnected }) {
  if (!url || !token) return null
  const room = new Room({ adaptiveStream: true, dynacast: true })
  room.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
    onTrack?.({ track, publication, participant })
  })
  room.on(RoomEvent.Disconnected, () => onDisconnected?.())
  await room.connect(url, token)
  return room
}

export async function requestOptimalCamAndMic() {
  const s = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60, max: 60 } },
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  })
  return s
}
