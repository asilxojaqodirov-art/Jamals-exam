# LiveKit Skill
- Use LiveKit JS SDK for live video, not snapshot polling.
- Publish: video 1280x720, frameRate ideal 60, adaptive to 30 then 480p if network bad.
- Audio: echoCancellation true, noiseSuppression true, autoGainControl true.
- Room: exam-<GROUP>. Student publishes 1 stream. Admin subscribes to all.
- Students do NOT hear each other. Admin can Mute One / Mute All / Talk to One / Broadcast.
- Camera OFF = NOT PENALIZED.
- Use official docs: https://docs.livekit.io
