import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { createClient } from '@supabase/supabase-js'
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const supabaseKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null

const DEFAULT_GROUPS = [
  'TEST-1',
  'Foundation',
  'Bootcamp',
  'Bootcamp 4 oylik',
  'Bootcamp 8',
  'Pre-29',
  'Pre-30',
  'Pre-32',
  'Adv 25',
  'Adv 27',
  'Adv 29',
  'Adv 30',
]

const FALLBACK_EXAMS = [
  { id: 'pre-sat-mid', title: 'Pre-SAT Mid', level: 'PRE-SAT', reading_count: 42, writing_count: 50, math_count: 30, duration_min: 120, is_enabled: true },
  { id: 'pre-sat-final', title: 'Pre-SAT Final', level: 'PRE-SAT', reading_count: 42, writing_count: 50, math_count: 30, duration_min: 140, is_enabled: false },
  { id: 'bootcamp-mid', title: 'Bootcamp Mid', level: 'BOOTCAMP', reading_count: 20, writing_count: 20, math_count: 15, duration_min: 60, is_enabled: false },
  { id: 'advanced-mid', title: 'Advanced Mid', level: 'ADVANCED', reading_count: 30, writing_count: 30, math_count: 20, duration_min: 150, is_enabled: false },
]

// 10-question sample bank (Reading + Writing + Math)
const BANK = [
  { id: 1, sec: 'Math', topic: 'Linear Equations', q: 'If 3x + 7 = 22, what is the value of x?', opts: ['3', '5', '7', '15'], a: 1 },
  { id: 2, sec: 'Math', topic: 'Percentages', q: 'What is 15% of 200?', opts: ['20', '25', '30', '35'], a: 2 },
  { id: 3, sec: 'Math', topic: 'Geometry', q: 'A rectangle has length 9 and width 4. What is its perimeter?', opts: ['13', '26', '36', '18'], a: 1 },
  { id: 4, sec: 'Math', topic: 'Algebra', q: 'If 2(x - 3) = 14, what is x?', opts: ['7', '8', '10', '11'], a: 2 },
  { id: 5, sec: 'Math', topic: 'Ratios', q: 'A car travels 180 km in 3 hours at constant speed. How far will it travel in 5 hours?', opts: ['240 km', '270 km', '300 km', '360 km'], a: 2 },
  { id: 6, sec: 'Writing', topic: 'Grammar', q: 'Choose the correct verb: "Neither the teacher nor the students ___ ready."', opts: ['is', 'are', 'was', 'be'], a: 1 },
  { id: 7, sec: 'Reading', topic: 'Vocabulary', q: 'Which word is closest in meaning to "ephemeral"?', opts: ['Permanent', 'Short-lived', 'Ancient', 'Complex'], a: 1 },
  { id: 8, sec: 'Reading', topic: 'Main Idea', passage: 'Urban streets lined with mature trees consistently record lower afternoon surface temperatures than treeless streets, reducing cooling energy demand in nearby buildings.', q: 'According to the passage, what is one effect of tree-lined urban streets?', opts: ['They increase traffic speed', 'They lower afternoon surface temperatures', 'They raise cooling energy demand', 'They eliminate street noise'], a: 1 },
  { id: 9, sec: 'Writing', topic: 'Transitions', q: '"The bus arrived twenty minutes late. ___, Mara missed the start of her first lecture."', opts: ['For example', 'Consequently', 'On the contrary', 'Meanwhile'], a: 1 },
  { id: 10, sec: 'Writing', topic: 'Grammar', q: 'Select the clearest sentence:', opts: ['She has wrote three essays today.', 'She has written three essays today.', 'She writing three essays today.', 'She have written three essays today.'], a: 1 },
]

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function genRandomCode() {
  let s = ''
  for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  return `JAMALS-${s}`
}

function shuffleArr(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function fmtErr(err) {
  if (!err) return ''
  const parts = [err.message || 'Unknown error']
  if (err.code) parts.push(`code: ${err.code}`)
  if (err.details) parts.push(err.details)
  if (err.hint) parts.push(`hint: ${err.hint}`)
  return parts.join(' | ')
}

function isMobileDevice() {
  return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 880
    gain.gain.value = 0.12
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.3)
  } catch {
    // ignore audio errors
  }
}

function Logo() {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <span
        style={{
          width: 36,
          height: 36,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #22332C, #141F1C)',
          border: '1.5px solid #3CB85C',
          display: 'grid',
          placeItems: 'center',
          fontWeight: 800,
          color: '#3CB85C',
          fontSize: 16,
        }}
      >
        J
      </span>
      <span style={{ lineHeight: 1.05, textAlign: 'left' }}>
        <span className="serif" style={{ display: 'block', fontWeight: 700, fontSize: 16, letterSpacing: '0.04em', color: '#FFFFFF' }}>
          JAMALS
        </span>
        <span style={{ display: 'block', fontSize: 9, fontWeight: 800, letterSpacing: '0.16em', color: '#B6C7BE', marginTop: 2 }}>
          IMTIHON
        </span>
      </span>
    </span>
  )
}

export default function App() {
  const [view, setView] = useState('student')
  const [adminUser, setAdminUser] = useState(null)
  const [loginUser, setLoginUser] = useState('')
  const [loginPass, setLoginPass] = useState('')
  const [loginErr, setLoginErr] = useState('')

  const [dbStatus, setDbStatus] = useState({ ok: false, checking: true, error: '', activeCount: 0 })
  const [exams, setExams] = useState(FALLBACK_EXAMS)
  const [customGroups, setCustomGroups] = useState([])
  const [activeCodes, setActiveCodes] = useState([])
  const [attempts, setAttempts] = useState([])
  const [accommodations, setAccommodations] = useState([])
  const [banner, setBanner] = useState(null)

  const [stGroup, setStGroup] = useState('TEST-1')
  const [stName, setStName] = useState('')
  const [stCode, setStCode] = useState('')
  const [wantAccom, setWantAccom] = useState(false)
  const [accomReason, setAccomReason] = useState('')
  const [stBusy, setStBusy] = useState(false)
  const [stErr, setStErr] = useState('')

  const [stage, setStage] = useState('landing')
  const [testMode, setTestMode] = useState(false)
  const [session, setSession] = useState(null)
  const [curIdx, setCurIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [flagged, setFlagged] = useState({})
  const [warnings, setWarnings] = useState([])
  const [flashReason, setFlashReason] = useState('')
  const [locked, setLocked] = useState(false)
  const [timeLeft, setTimeLeft] = useState(20 * 60)

  // Mandatory Camera, Mic & Entire-Screen Share (Desktop)
  const [camOk, setCamOk] = useState(false)
  const [faceVerified, setFaceVerified] = useState(false)
  const [faceCheckMsg, setFaceCheckMsg] = useState('Kamera yoqilmagan')
  const [micOk, setMicOk] = useState(false)
  const [screenOk, setScreenOk] = useState(false)
  const checkVideoRef = useRef(null)
  const [checkErr, setCheckErr] = useState('')
  const [micLevel, setMicLevel] = useState(0)
  const [fsOk, setFsOk] = useState(false)
  const [fsBlockedOverlay, setFsBlockedOverlay] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [submittedAt, setSubmittedAt] = useState('')
  const [wmPos, setWmPos] = useState(0)

  const [adminTab, setAdminTab] = useState('codes')
  const [selExamId, setSelExamId] = useState('pre-sat-mid')
  const [selGroup, setSelGroup] = useState('TEST-1')
  const [newGroupInput, setNewGroupInput] = useState('')
  const [justGenerated, setJustGenerated] = useState([])
  const [codeFilterExam, setCodeFilterExam] = useState('all')
  const [codeFilterGroup, setCodeFilterGroup] = useState('all')
  const [cctvSearch, setCctvSearch] = useState('')
  const [cctvExamFilter, setCctvExamFilter] = useState('all')
  const [cctvGroupFilter, setCctvGroupFilter] = useState('all')
  const [selectedAttempt, setSelectedAttempt] = useState(null)
  const [adminBusy, setAdminBusy] = useState(false)
  const [cctvTick, setCctvTick] = useState(Date.now())
  const [rtcStatus, setRtcStatus] = useState('idle') // 'idle' | 'connecting' | 'live' | 'error'
  const [rtcMuted, setRtcMuted] = useState(true)

  const adminCamVideoRef = useRef(null)
  const adminScreenVideoRef = useRef(null)
  const adminAudioRef = useRef(null)
  const adminPcRef = useRef(null)
  const adminRtcChanRef = useRef(null)

  const answersRef = useRef({})
  const warningsRef = useRef([])
  const sessionRef = useRef(null)
  const finishedRef = useRef(false)
  const stageRef = useRef('landing')
  const lastExitWarnRef = useRef(0)

  const camStreamRef = useRef(null)
  const micStreamRef = useRef(null)
  const screenStreamRef = useRef(null)
  const videoRef = useRef(null)
  const screenVideoRef = useRef(null)
  const micAnalyserRef = useRef(null)
  const micLevelRef = useRef(0)
  const camOkRef = useRef(false)
  const micOkRef = useRef(false)
  const screenOkRef = useRef(false)

  useEffect(() => { answersRef.current = answers }, [answers])
  useEffect(() => { warningsRef.current = warnings }, [warnings])
  useEffect(() => { sessionRef.current = session }, [session])
  useEffect(() => { stageRef.current = stage }, [stage])
  useEffect(() => { camOkRef.current = camOk }, [camOk])
  useEffect(() => { micOkRef.current = micOk }, [micOk])
  useEffect(() => { screenOkRef.current = screenOk }, [screenOk])

  const allGroups = useMemo(() => {
    const set = new Set([...DEFAULT_GROUPS, ...customGroups])
    activeCodes.forEach((c) => { if (c.group_name) set.add(c.group_name) })
    attempts.forEach((a) => { if (a.group_name) set.add(a.group_name) })
    return Array.from(set)
  }, [customGroups, activeCodes, attempts])

  const stopMediaStreams = useCallback(() => {
    [camStreamRef, micStreamRef, screenStreamRef].forEach((r) => {
      if (r.current) {
        r.current.getTracks().forEach((t) => t.stop())
        r.current = null
      }
    })
    micAnalyserRef.current = null
    setCamOk(false)
    setMicOk(false)
    setScreenOk(false)
  }, [])

  const loadAll = useCallback(async () => {
    if (!supabase) {
      setDbStatus({
        ok: false,
        checking: false,
        error: 'VITE_SUPABASE_URL yoki VITE_SUPABASE_ANON_KEY topilmadi (Vercel env vars tekshiring).',
        activeCount: 0,
      })
      return
    }

    try {
      const [exRes, codeRes, attRes, accRes] = await Promise.all([
        supabase.from('exams').select('*').order('id'),
        supabase.from('exam_codes').select('*').eq('is_burned', false).order('created_at', { ascending: false }),
        supabase.from('attempts').select('*').order('started_at', { ascending: false }).limit(150),
        supabase.from('accommodations').select('*').order('id', { ascending: false }).limit(100),
      ])

      const firstErr = exRes.error || codeRes.error || attRes.error || accRes.error
      if (firstErr) {
        setDbStatus({ ok: false, checking: false, error: fmtErr(firstErr), activeCount: 0 })
        return
      }

      if (exRes.data && exRes.data.length > 0) setExams(exRes.data)
      setActiveCodes(codeRes.data || [])
      setAttempts(attRes.data || [])
      setAccommodations(accRes.data || [])
      setCctvTick(Date.now())
      setDbStatus({ ok: true, checking: false, error: '', activeCount: (codeRes.data || []).length })
    } catch (e) {
      setDbStatus({ ok: false, checking: false, error: e.message || String(e), activeCount: 0 })
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  // Zero-delay Supabase Realtime WebSocket for Admin + 15s fallback sync
  useEffect(() => {
    if (view !== 'admin' || !supabase) return
    const ch = supabase
      .channel('admin-realtime-all')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attempts' }, (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          setAttempts((prev) => [payload.new, ...prev.filter((a) => a.id !== payload.new.id)])
        } else if (payload.eventType === 'UPDATE' && payload.new) {
          setAttempts((prev) => prev.map((a) => (a.id === payload.new.id ? payload.new : a)))
          setSelectedAttempt((prev) => (prev && prev.id === payload.new.id ? payload.new : prev))
        } else if (payload.eventType === 'DELETE' && payload.old) {
          setAttempts((prev) => prev.filter((a) => a.id !== payload.old.id))
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'exam_codes' }, () => {
        loadAll()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'accommodations' }, () => {
        loadAll()
      })
      .subscribe()

    const fallbackTimer = setInterval(() => {
      loadAll()
    }, 15000)

    return () => {
      clearInterval(fallbackTimer)
      supabase.removeChannel(ch)
    }
  }, [view, loadAll])

  function buildRandomizedQuestions() {
    const qOrder = shuffleArr(BANK)
    return qOrder.map((q) => {
      const tagged = q.opts.map((text, idx) => ({ text, isCorrect: idx === q.a }))
      const shuffledOpts = shuffleArr(tagged)
      return {
        ...q,
        shuffledOpts: shuffledOpts.map((o) => o.text),
        correctIdx: shuffledOpts.findIndex((o) => o.isCorrect),
      }
    })
  }

  function buildDeviceInfo() {
    const dev = isMobileDevice() ? 'Phone' : 'Laptop'
    const camTxt = camOkRef.current ? 'CAM ON' : 'CAM OFF'
    const micTxt = micOkRef.current ? `MIC:${micLevelRef.current}%` : 'MIC OFF'
    const scrTxt = screenOkRef.current ? 'SCREEN ON' : isMobileDevice() ? 'MOBILE' : 'SCREEN OFF'
    const multiMon = window.screen?.isExtended ? ' | MULTI-MONITOR' : ''
    return `${dev} | ${camTxt} | ${micTxt} | ${scrTxt}${multiMon}`
  }

  // Real Jamals PASS/FAIL rule: English = (Reading + Writing) / 2 >= 60 AND Math >= 60 (no rounding)
  const finishExam = useCallback(async (autoFail = false) => {
    if (finishedRef.current || !sessionRef.current) return
    finishedRef.current = true
    const sess = sessionRef.current
    const ans = answersRef.current
    const warns = warningsRef.current

    let readOk = 0, readTot = 0
    let writeOk = 0, writeTot = 0
    let mathOk = 0, mathTot = 0

    sess.built.forEach((q, idx) => {
      const isRight = ans[idx] === q.correctIdx
      if (q.sec === 'Reading') {
        readTot++
        if (isRight) readOk++
      } else if (q.sec === 'Writing') {
        writeTot++
        if (isRight) writeOk++
      } else {
        mathTot++
        if (isRight) mathOk++
      }
    })

    const readingPct = readTot ? (readOk / readTot) * 100 : 0
    const writingPct = writeTot ? (writeOk / writeTot) * 100 : 0
    const englishPct = (readingPct + writingPct) / 2
    const mathPct = mathTot ? (mathOk / mathTot) * 100 : 0

    const passed = !autoFail && englishPct >= 60 && mathPct >= 60
    const status = autoFail ? 'AUTO-SUBMIT FAIL (3 warnings)' : 'SUBMITTED'

    if (supabase && sess.attemptId && !sess.isTest) {
      await supabase
        .from('attempts')
        .update({
          status,
          submitted_at: new Date().toISOString(),
          answers: ans,
          warnings: warns,
          english_pct: Number(englishPct.toFixed(2)),
          math_pct: Number(mathPct.toFixed(2)),
          passed,
          device_fingerprint: buildDeviceInfo(),
        })
        .eq('id', sess.attemptId)
    }

    stopMediaStreams()
    setFsBlockedOverlay(false)
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    }
    setSubmittedAt(new Date().toLocaleString())
    setStage('done')
    loadAll()
  }, [loadAll, stopMediaStreams])

  const triggerWarning = useCallback(async (reason, isExitEvent = false) => {
    if (stageRef.current !== 'exam' || finishedRef.current) return
    if (isExitEvent) {
      const now = Date.now()
      if (now - lastExitWarnRef.current < 1500) return
      lastExitWarnRef.current = now
    }

    const entry = { reason, at: new Date().toLocaleTimeString() }
    const next = [...warningsRef.current, entry]
    warningsRef.current = next
    setWarnings(next)
    setFlashReason(reason)
    setLocked(true)
    playBeep()
    setTimeout(() => setFlashReason(''), 1500)
    setTimeout(() => setLocked(false), 6000)

    const sess = sessionRef.current
    if (supabase && sess?.attemptId && !sess.isTest) {
      await supabase
        .from('attempts')
        .update({
          warnings: next,
          answers: answersRef.current,
          status: next.length >= 3 ? 'AUTO-SUBMIT FAIL (3 warnings)' : 'in_progress',
          passed: next.length >= 3 ? false : null,
        })
        .eq('id', sess.attemptId)
    }

    if (next.length >= 3) {
      finishExam(true)
    }
  }, [finishExam])

  // Exam timer
  // Student WebRTC broadcaster (0-delay live Cam + Mic + Entire Screen via Supabase Realtime Broadcast)
  useEffect(() => {
    if (stage !== 'exam' || !supabase || !session?.attemptId || session.isTest) return
    const attemptId = session.attemptId
    const peers = new Map()
    const pendingIce = new Map()

    const ch = supabase.channel(`rtc:${attemptId}`)
    ch.on('broadcast', { event: 'signal' }, async ({ payload }) => {
      if (!payload || payload.from === 'student') return
      const viewerId = payload.viewerId
      if (!viewerId) return

      if (payload.type === 'WATCH_REQUEST') {
        if (peers.has(viewerId)) {
          peers.get(viewerId).close()
          peers.delete(viewerId)
        }
        const pc = new RTCPeerConnection({
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        })
        peers.set(viewerId, pc)
        pendingIce.set(viewerId, [])

        const camTrack = camStreamRef.current?.getVideoTracks()[0]
        const micTrack = micStreamRef.current?.getAudioTracks()[0]
        const scrTrack = screenStreamRef.current?.getVideoTracks()[0]
        if (camTrack) pc.addTrack(camTrack, camStreamRef.current)
        if (micTrack) pc.addTrack(micTrack, micStreamRef.current)
        if (scrTrack) pc.addTrack(scrTrack, screenStreamRef.current)

        pc.onicecandidate = (ev) => {
          if (ev.candidate) {
            ch.send({
              type: 'broadcast',
              event: 'signal',
              payload: { from: 'student', viewerId, type: 'ICE', candidate: ev.candidate },
            })
          }
        }

        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        ch.send({
          type: 'broadcast',
          event: 'signal',
          payload: {
            from: 'student',
            viewerId,
            type: 'OFFER',
            sdp: offer,
            camTrackId: camTrack?.id || null,
            scrTrackId: scrTrack?.id || null,
          },
        })
      } else if (payload.type === 'ANSWER') {
        const pc = peers.get(viewerId)
        if (pc && payload.sdp) {
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
          const queued = pendingIce.get(viewerId) || []
          for (const cand of queued) {
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {})
          }
          pendingIce.set(viewerId, [])
        }
      } else if (payload.type === 'ICE' && payload.candidate) {
        const pc = peers.get(viewerId)
        if (pc && pc.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {})
        } else if (pendingIce.has(viewerId)) {
          pendingIce.get(viewerId).push(payload.candidate)
        }
      }
    }).subscribe()

    return () => {
      peers.forEach((pc) => pc.close())
      peers.clear()
      supabase.removeChannel(ch)
    }
  }, [stage, session?.attemptId, session?.isTest])

  // Admin WebRTC receiver when inspecting an active (in_progress) student in CCTV
  useEffect(() => {
    if (adminPcRef.current) {
      adminPcRef.current.close()
      adminPcRef.current = null
    }
    if (adminRtcChanRef.current && supabase) {
      supabase.removeChannel(adminRtcChanRef.current)
      adminRtcChanRef.current = null
    }
    if (view !== 'admin' || adminTab !== 'cctv' || !selectedAttempt || selectedAttempt.status !== 'in_progress' || !supabase) {
      setRtcStatus('idle')
      return
    }

    setRtcStatus('connecting')
    const viewerId = Math.random().toString(36).slice(2)
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    })
    adminPcRef.current = pc

    let trackMeta = { camTrackId: null, scrTrackId: null }
    let videoCount = 0
    const pendingIce = []

    pc.ontrack = (ev) => {
      const track = ev.track
      const stream = ev.streams?.[0] || new MediaStream([track])
      if (track.kind === 'audio') {
        if (adminAudioRef.current) {
          adminAudioRef.current.srcObject = stream
          adminAudioRef.current.play().catch(() => {})
        }
      } else if (track.kind === 'video') {
        const isScreen =
          (trackMeta.scrTrackId && track.id === trackMeta.scrTrackId) ||
          (!trackMeta.camTrackId && videoCount > 0)
        videoCount++
        const target = isScreen ? adminScreenVideoRef.current : adminCamVideoRef.current
        if (target) {
          target.srcObject = new MediaStream([track])
          target.play().catch(() => {})
        }
        setRtcStatus('live')
      }
    }

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') setRtcStatus('live')
      else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') setRtcStatus('error')
    }

    const ch = supabase.channel(`rtc:${selectedAttempt.id}`)
    adminRtcChanRef.current = ch

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        ch.send({
          type: 'broadcast',
          event: 'signal',
          payload: { from: 'admin', viewerId, type: 'ICE', candidate: ev.candidate },
        })
      }
    }

    ch.on('broadcast', { event: 'signal' }, async ({ payload }) => {
      if (!payload || payload.from !== 'student' || payload.viewerId !== viewerId) return
      if (payload.type === 'OFFER' && payload.sdp) {
        trackMeta = { camTrackId: payload.camTrackId, scrTrackId: payload.scrTrackId }
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
        for (const cand of pendingIce) {
          await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {})
        }
        pendingIce.length = 0
        const ans = await pc.createAnswer()
        await pc.setLocalDescription(ans)
        ch.send({
          type: 'broadcast',
          event: 'signal',
          payload: { from: 'admin', viewerId, type: 'ANSWER', sdp: ans },
        })
      } else if (payload.type === 'ICE' && payload.candidate) {
        if (pc.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {})
        } else {
          pendingIce.push(payload.candidate)
        }
      }
    }).subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        ch.send({
          type: 'broadcast',
          event: 'signal',
          payload: { from: 'admin', viewerId, type: 'WATCH_REQUEST' },
        })
      }
    })

    return () => {
      pc.close()
      supabase.removeChannel(ch)
    }
  }, [view, adminTab, selectedAttempt?.id, selectedAttempt?.status])

  useEffect(() => {
    if (stage !== 'exam') return
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t)
          finishExam(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [stage, finishExam])

  // Attach webcam & screen streams to video elements
  useEffect(() => {
    if (stage === 'exam') {
      if (videoRef.current && camStreamRef.current) {
        videoRef.current.srcObject = camStreamRef.current
        videoRef.current.play().catch(() => {})
      }
      if (screenVideoRef.current && screenStreamRef.current) {
        screenVideoRef.current.srcObject = screenStreamRef.current
        screenVideoRef.current.play().catch(() => {})
      }
    }
  }, [stage])

  // Live mic meter sampling every 500ms
  useEffect(() => {
    if (stage !== 'exam' || !micAnalyserRef.current) return
    const analyser = micAnalyserRef.current
    const data = new Uint8Array(analyser.fftSize)
    const t = setInterval(() => {
      analyser.getByteTimeDomainData(data)
      let sum = 0
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128
        sum += v * v
      }
      const rms = Math.sqrt(sum / data.length)
      const pct = Math.min(100, Math.round(rms * 260))
      micLevelRef.current = pct
      setMicLevel(pct)
    }, 500)
    return () => clearInterval(t)
  }, [stage])

  // Every 10s: save answers + upload webcam (latest.jpg) & screen (screen.jpg) to Supabase Storage cctv bucket
  useEffect(() => {
    if (stage !== 'exam') return
    const uploadSnapshots = async () => {
      const sess = sessionRef.current
      if (!supabase || !sess?.attemptId || sess.isTest) return

      await supabase
        .from('attempts')
        .update({
          answers: answersRef.current,
          warnings: warningsRef.current,
          device_fingerprint: buildDeviceInfo(),
        })
        .eq('id', sess.attemptId)

      const captureAndUpload = async (vidEl, w, h, q, filename) => {
        if (!vidEl || vidEl.readyState < 2) return
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(vidEl, 0, 0, w, h)
        const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', q))
        if (blob) {
          await supabase.storage
            .from('cctv')
            .upload(`${sess.attemptId}/${filename}`, blob, {
              upsert: true,
              contentType: 'image/jpeg',
              cacheControl: '0',
            })
        }
      }

      try {
        if (camStreamRef.current) await captureAndUpload(videoRef.current, 320, 240, 0.5, 'latest.jpg')
        if (screenStreamRef.current) await captureAndUpload(screenVideoRef.current, 640, 360, 0.45, 'screen.jpg')
      } catch {
        // ignore snapshot errors
      }
    }

    const initTimer = setTimeout(uploadSnapshots, 1200)
    const t = setInterval(uploadSnapshots, 3000)
    return () => { clearTimeout(initTimer); clearInterval(t) }
  }, [stage])

  useEffect(() => {
    if (stage !== 'exam') return
    const t = setInterval(() => setWmPos((p) => (p + 1) % 4), 25000)
    return () => clearInterval(t)
  }, [stage])

  // Multi-tab / duplicate-session detection via BroadcastChannel
  useEffect(() => {
    if (stage !== 'exam' || typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel('jamals_exam_lock')
    const tabId = Math.random().toString(36).slice(2)
    ch.postMessage({ type: 'OPENED', tabId, code: sessionRef.current?.code })
    ch.onmessage = (e) => {
      if (e.data?.tabId !== tabId) {
        triggerWarning('SECOND TAB / DUPLICATE SESSION', true)
      }
    }
    return () => ch.close()
  }, [stage, triggerWarning])

  // Proctoring listeners during exam
  useEffect(() => {
    if (stage !== 'exam') return
    const mobile = isMobileDevice()
    const onVis = () => { if (document.hidden) triggerWarning('TAB SWITCH / ALT+TAB', true) }
    const onBlur = () => { triggerWarning('WINDOW BLUR / ALT+TAB', true) }
    const onCtx = (e) => { e.preventDefault(); triggerWarning('RIGHT-CLICK BLOCKED') }
    const onCopy = (e) => { e.preventDefault(); triggerWarning('COPY / PASTE BLOCKED') }
    const onFs = () => {
      if (document.fullscreenElement) {
        setFsOk(true)
        setFsBlockedOverlay(false)
      } else {
        setFsOk(false)
        if (!mobile) setFsBlockedOverlay(true)
        triggerWarning('FULLSCREEN EXIT', true)
      }
    }
    const onKey = (e) => {
      const k = e.key.toLowerCase()
      if (
        k === 'printscreen' ||
        k === 'f12' ||
        ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'p', 's', 'u'].includes(k)) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(k))
      ) {
        e.preventDefault()
        triggerWarning('SHORTCUT / DEVTOOLS BLOCKED')
      }
    }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('blur', onBlur)
    document.addEventListener('contextmenu', onCtx)
    document.addEventListener('copy', onCopy)
    document.addEventListener('cut', onCopy)
    document.addEventListener('paste', onCopy)
    document.addEventListener('fullscreenchange', onFs)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('contextmenu', onCtx)
      document.removeEventListener('copy', onCopy)
      document.removeEventListener('cut', onCopy)
      document.removeEventListener('paste', onCopy)
      document.removeEventListener('fullscreenchange', onFs)
      document.removeEventListener('keydown', onKey)
    }
  }, [stage, triggerWarning])

  useEffect(() => {
    if (stage !== 'exam' || locked || fsBlockedOverlay) return
    const onNavKey = (e) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1
        setAnswers((prev) => ({ ...prev, [curIdx]: idx }))
      } else if (e.key === 'ArrowRight') {
        setCurIdx((v) => Math.min(BANK.length - 1, v + 1))
      } else if (e.key === 'ArrowLeft') {
        setCurIdx((v) => Math.max(0, v - 1))
      }
    }
    document.addEventListener('keydown', onNavKey)
    return () => document.removeEventListener('keydown', onNavKey)
  }, [stage, curIdx, locked, fsBlockedOverlay])

  // AI Face Verification on Device Check screen (rejects blocked/shuttered/lock-icon cameras)
  useEffect(() => {
    if (stage !== 'check' || !camOk || !camStreamRef.current) return
    if (checkVideoRef.current) {
      checkVideoRef.current.srcObject = camStreamRef.current
      checkVideoRef.current.play().catch(() => {})
    }

    let cancelled = false
    let landmarker = null
    let timer = null

    async function startFaceCheck() {
      setFaceCheckMsg('AI yuzni tekshirmoqda...')
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        )
        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numFaces: 2,
        })
      } catch {
        // Fallback: if WASM fails, verify non-blank live video variance
        landmarker = null
      }

      if (cancelled) return

      timer = setInterval(() => {
        const vid = checkVideoRef.current
        if (!vid || vid.readyState < 2) return

        if (landmarker) {
          const res = landmarker.detectForVideo(vid, performance.now())
          const count = res?.faceLandmarks?.length || 0
          if (count === 1) {
            setFaceVerified(true)
            setFaceCheckMsg('Yuz aniqlandi ✓')
          } else if (count > 1) {
            setFaceVerified(false)
            setFaceCheckMsg('Kamerada 1 dan ortiq odam ko‘rinyapti! Faqat o‘zingiz bo‘ling.')
          } else {
            setFaceVerified(false)
            setFaceCheckMsg('Yuz topilmadi! Kamera yopiq/qulflangan bo‘lishi mumkin — yuzingizni ko‘rsating.')
          }
        } else {
          // Pixel variance check to block flat/shuttered/lock-icon cameras
          const c = document.createElement('canvas')
          c.width = 64
          c.height = 48
          const ctx = c.getContext('2d')
          ctx.drawImage(vid, 0, 0, 64, 48)
          const d = ctx.getImageData(0, 0, 64, 48).data
          let sum = 0, sq = 0, n = d.length / 4
          for (let i = 0; i < d.length; i += 4) {
            const lum = (d[i] + d[i + 1] + d[i + 2]) / 3
            sum += lum
            sq += lum * lum
          }
          const mean = sum / n
          const std = Math.sqrt(Math.max(0, sq / n - mean * mean))
          if (mean > 25 && std > 18) {
            setFaceVerified(true)
            setFaceCheckMsg('Kamera tasviri tasdiqlandi ✓')
          } else {
            setFaceVerified(false)
            setFaceCheckMsg('Kamera qorong‘i yoki yopiq — ochib yuzingizni ko‘rsating.')
          }
        }
      }, 450)
    }

    startFaceCheck()
    return () => {
      cancelled = true
      if (timer) clearInterval(timer)
      if (landmarker) landmarker.close?.()
    }
  }, [stage, camOk])

  // Mandatory Camera + Mic request
  async function requestMandatoryCamAndMic() {
    setCheckErr('')
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240 },
        audio: true,
      })
      const vTracks = s.getVideoTracks()
      const aTracks = s.getAudioTracks()
      if (!vTracks.length || !aTracks.length) {
        setCheckErr('Kamera va mikrofonning ikkalasi ham yoqilgan bo‘lishi shart.')
        return
      }
      camStreamRef.current = new MediaStream(vTracks)
      micStreamRef.current = new MediaStream(aTracks)

      vTracks[0].onended = () => {
        setCamOk(false)
        if (stageRef.current === 'exam') triggerWarning('CAMERA DISCONNECTED')
      }
      aTracks[0].onended = () => {
        setMicOk(false)
        if (stageRef.current === 'exam') triggerWarning('MICROPHONE DISCONNECTED')
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (AudioCtx) {
        const ctx = new AudioCtx()
        const src = ctx.createMediaStreamSource(micStreamRef.current)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 256
        src.connect(analyser)
        micAnalyserRef.current = analyser
      }

      setCamOk(true)
      setMicOk(true)
    } catch (e) {
      setCamOk(false)
      setMicOk(false)
      setCheckErr(`Kamera va mikrofon majburiy! Ruxsat bering (${e.message}).`)
    }
  }

  // Mandatory Entire-Screen Share on Desktop
  async function requestMandatoryScreenShare() {
    setCheckErr('')
    if (isMobileDevice()) {
      setScreenOk(true)
      return
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setCheckErr('Brauzeringiz ekran ulashishni (Screen Share) qo‘llab-quvvatlamaydi. Chrome yoki Brave ishlating.')
      return
    }
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'monitor' },
        audio: false,
      })
      const track = s.getVideoTracks()[0]
      const settings = track.getSettings ? track.getSettings() : {}
      if (settings.displaySurface && settings.displaySurface !== 'monitor') {
        s.getTracks().forEach((t) => t.stop())
        setScreenOk(false)
        setCheckErr('Faqat bitta tab/oyna emas — "Entire Screen" (Butun ekran) ni tanlashingiz shart!')
        return
      }
      track.onended = () => {
        setScreenOk(false)
        if (stageRef.current === 'exam') triggerWarning('SCREEN SHARE STOPPED')
      }
      screenStreamRef.current = s
      setScreenOk(true)
    } catch (e) {
      setScreenOk(false)
      setCheckErr(`Ekran ulashish (Entire Screen) majburiy! (${e.message})`)
    }
  }

  async function validateStudentCode() {
    setStErr('')
    const nm = stName.trim()
    const c = stCode.trim().toUpperCase()
    if (!nm) { setStErr("To'liq ism va familiyangizni kiriting."); return }
    if (!c) { setStErr('Bir martalik kodni kiriting.'); return }
    if (!supabase) { setStErr('Supabase ulanmagan — env vars tekshiring.'); return }

    setStBusy(true)
    try {
      const { data: found, error } = await supabase
        .from('exam_codes')
        .select('*')
        .eq('code', c)
        .eq('is_burned', false)
        .maybeSingle()

      if (error) {
        setStErr(`Supabase xatosi: ${fmtErr(error)}`)
        return
      }

      if (!found) {
        const { data: burnedCheck, error: checkErr } = await supabase
          .from('exam_codes')
          .select('code, is_burned, group_name')
          .eq('code', c)
          .maybeSingle()

        if (checkErr) {
          setStErr(`Supabase xatosi: ${fmtErr(checkErr)}`)
        } else if (burnedCheck && burnedCheck.is_burned) {
          setStErr(`Kod (${c}) allaqachon ishlatilgan (is_burned = true). Admin yangi kod berishi kerak.`)
        } else {
          setStErr(`Kod (${c}) Supabase exam_codes jadvalida topilmadi.`)
        }
        return
      }

      if (found.group_name && found.group_name !== stGroup) {
        setStErr(`Bu kod "${found.group_name}" guruhiga biriktirilgan. Iltimos, to'g'ri guruhni tanlang.`)
        return
      }

      const matchedExam = exams.find((e) => e.id === found.exam_id) || exams[0]
      setSession({
        attemptId: null,
        code: c,
        name: nm,
        group: stGroup,
        exam: matchedExam,
        built: null,
        isTest: false,
      })
      setStage('validated')
    } finally {
      setStBusy(false)
    }
  }

  async function burnAndPrepareExam() {
    if (!session) return
    setStErr('')
    setStBusy(true)
    try {
      const built = buildRandomizedQuestions()
      if (session.isTest) {
        setSession({ ...session, built })
        setCurIdx(0)
        setAnswers({})
        setFlagged({})
        setWarnings([])
        finishedRef.current = false
        setTimeLeft(20 * 60)
        setStage('check')
        return
      }

      const { data: burnedRow, error: burnErr } = await supabase
        .from('exam_codes')
        .update({ is_burned: true })
        .eq('code', session.code)
        .eq('is_burned', false)
        .select()
        .maybeSingle()

      if (burnErr) {
        setStErr(`Kodni band qilishda xato: ${fmtErr(burnErr)}`)
        return
      }
      if (!burnedRow) {
        setStErr(`Kod (${session.code}) allaqachon ishlatilgan.`)
        return
      }

      if (wantAccom) {
        await supabase.from('accommodations').insert({
          student_name: session.name,
          reason: accomReason.trim() || "Imtiyoz so'raldi",
          status: 'pending',
        })
      }

      const { data: ins, error: attErr } = await supabase
        .from('attempts')
        .insert({
          code: session.code,
          student_name: session.name,
          group_name: session.group,
          exam_id: session.exam.id,
          device_fingerprint: buildDeviceInfo(),
          status: 'in_progress',
          warnings: [],
          answers: {},
        })
        .select()
        .single()

      if (attErr) {
        setStErr(`Attempt yaratishda xato: ${fmtErr(attErr)}`)
        return
      }

      setSession({ ...session, attemptId: ins.id, built })
      setCurIdx(0)
      setAnswers({})
      setFlagged({})
      setWarnings([])
      finishedRef.current = false
      setTimeLeft(20 * 60)
      setStage('check')
      loadAll()
    } finally {
      setStBusy(false)
    }
  }

  async function enterFullscreenAndBegin() {
    try {
      await document.documentElement.requestFullscreen()
      setFsOk(true)
      setFsBlockedOverlay(false)
    } catch {
      setFsOk(false)
      if (!isMobileDevice()) setFsBlockedOverlay(true)
    }
    setStage('exam')
  }

  function resetToLanding() {
    stopMediaStreams()
    setStage('landing')
    setSession(null)
    setTestMode(false)
    setStCode('')
    setStErr('')
    setCheckErr('')
    setAnswers({})
    setWarnings([])
    setFsBlockedOverlay(false)
    finishedRef.current = false
  }

  function handleStaffLogin(e) {
    e?.preventDefault()
    setLoginErr('')
    if (loginUser.trim() === 'rahbar' && loginPass === 'jamals123') {
      setAdminUser({ username: 'rahbar', name: 'Rahbar', role: 'SUPER_ADMIN' })
      setView('admin')
      loadAll()
    } else {
      setLoginErr("Login yoki parol noto'g'ri.")
    }
  }

  async function generateCodesBatch(count) {
    if (!supabase) { setBanner({ type: 'err', text: 'Supabase ulanmagan.' }); return }
    setAdminBusy(true)
    setJustGenerated([])
    try {
      const existingSet = new Set(activeCodes.map((c) => c.code))
      const rows = []
      for (let i = 0; i < count; i++) {
        let code = genRandomCode()
        while (existingSet.has(code)) code = genRandomCode()
        existingSet.add(code)
        rows.push({
          code,
          exam_id: selExamId,
          group_name: selGroup,
          is_burned: false,
        })
      }

      const { data, error } = await supabase.from('exam_codes').insert(rows).select()
      if (error) {
        setBanner({ type: 'err', text: `Kod yaratishda xato: ${fmtErr(error)}` })
        return
      }
      const createdList = (data || rows).map((r) => r.code)
      setJustGenerated(createdList)
      setBanner({ type: 'ok', text: `${createdList.length} ta kod yaratildi (${selGroup} · ${selExamId}).` })
      await loadAll()
    } finally {
      setAdminBusy(false)
    }
  }

  async function clearTestData() {
    if (!supabase) return
    setAdminBusy(true)
    try {
      const { error: delErr } = await supabase
        .from('attempts')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000')
      if (delErr) {
        setBanner({ type: 'err', text: `Attempts tozalashda xato: ${fmtErr(delErr)}` })
        return
      }
      const { error: updErr } = await supabase
        .from('exam_codes')
        .update({ is_burned: false })
        .in('code', ['TEST-S1', 'TEST-S2', 'TEST-S3'])
      if (updErr) {
        setBanner({ type: 'err', text: `TEST kodlarni tiklashda xato: ${fmtErr(updErr)}` })
        return
      }
      setBanner({ type: 'ok', text: 'Test urinishlar tozalandi va TEST-S1, TEST-S2, TEST-S3 qayta faollashtirildi.' })
      await loadAll()
    } finally {
      setAdminBusy(false)
    }
  }

  async function decideAccommodation(id, status) {
    if (!supabase) return
    const { error } = await supabase
      .from('accommodations')
      .update({
        status,
        decided_by: adminUser?.name || 'Rahbar',
        decided_at: new Date().toISOString(),
      })
      .eq('id', id)
    if (error) {
      setBanner({ type: 'err', text: `Imtiyozni yangilashda xato: ${fmtErr(error)}` })
      return
    }
    setBanner({ type: 'ok', text: `Imtiyoz holati: ${status}` })
    await loadAll()
  }

  function copyText(text, label) {
    navigator.clipboard?.writeText(text).catch(() => {})
    setBanner({ type: 'ok', text: `${label || 'Nusxalandi'}: ${text}` })
  }

  function safeCsvCell(val) {
    const s = String(val ?? '').replace(/"/g, '""')
    const sanitized = /^[=+\-@]/.test(s) ? `'${s}` : s
    return `"${sanitized}"`
  }

  function copyAttemptsCsv() {
    const header = ['Student', 'Group', 'Exam', 'Code', 'Status', 'Result', 'English%', 'Math%', 'Warnings', 'Started']
    const rows = filteredAttempts.map((a) => [
      safeCsvCell(a.student_name),
      safeCsvCell(a.group_name),
      safeCsvCell(a.exam_id),
      safeCsvCell(a.code),
      safeCsvCell(a.status),
      safeCsvCell(a.status === 'in_progress' ? 'IN PROGRESS' : a.passed ? 'PASS' : 'FAIL'),
      a.english_pct ?? '',
      a.math_pct ?? '',
      Array.isArray(a.warnings) ? a.warnings.length : 0,
      safeCsvCell(a.started_at),
    ])
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
    navigator.clipboard?.writeText(csv).catch(() => {})
    setBanner({ type: 'ok', text: 'CSV buferga nusxalandi.' })
  }

  function getSnapshotUrl(attemptId, file) {
    if (!supabase || !attemptId) return ''
    const { data } = supabase.storage.from('cctv').getPublicUrl(`${attemptId}/${file}`)
    return `${data.publicUrl}?t=${cctvTick}`
  }

  function renderPassFailBadge(a) {
    if (a.status === 'in_progress') return <span className="chip chip-amber">IN PROGRESS</span>
    if ((a.status || '').includes('FAIL')) return <span className="chip chip-red">FAIL</span>
    if (a.passed === true) return <span className="chip chip-green">PASS</span>
    if (a.passed === false) return <span className="chip chip-red">FAIL</span>
    const eng = Number(a.english_pct ?? 0)
    const mth = Number(a.math_pct ?? 0)
    return eng >= 60 && mth >= 60
      ? <span className="chip chip-green">PASS</span>
      : <span className="chip chip-red">FAIL</span>
  }

  const filteredActiveCodes = useMemo(() => {
    return activeCodes.filter((c) => {
      const okE = codeFilterExam === 'all' || c.exam_id === codeFilterExam
      const okG = codeFilterGroup === 'all' || c.group_name === codeFilterGroup
      return okE && okG
    })
  }, [activeCodes, codeFilterExam, codeFilterGroup])

  const filteredAttempts = useMemo(() => {
    const q = cctvSearch.trim().toLowerCase()
    return attempts.filter((a) => {
      const okQ =
        !q ||
        (a.student_name || '').toLowerCase().includes(q) ||
        (a.group_name || '').toLowerCase().includes(q) ||
        (a.code || '').toLowerCase().includes(q)
      const okE = cctvExamFilter === 'all' || a.exam_id === cctvExamFilter
      const okG = cctvGroupFilter === 'all' || a.group_name === cctvGroupFilter
      return okQ && okE && okG
    })
  }, [attempts, cctvSearch, cctvExamFilter, cctvGroupFilter])

  const inProgressCount = attempts.filter((a) => a.status === 'in_progress').length
  const passedCount = attempts.filter((a) => a.status === 'SUBMITTED' && a.passed === true).length
  const failedCount = attempts.filter((a) => a.status !== 'in_progress' && a.passed === false).length
  const pendingAccCount = accommodations.filter((a) => a.status === 'pending').length

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const ss = String(timeLeft % 60).padStart(2, '0')

  const mobileDevice = isMobileDevice()
  const readyForRules = camOk && faceVerified && micOk && (mobileDevice || screenOk)

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button
            onClick={() => { if (stage !== 'exam') { setView('student'); resetToLanding() } }}
            style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}
          >
            <Logo />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className={`chip ${dbStatus.ok ? 'chip-green' : 'chip-red'}`}>
              {dbStatus.checking
                ? 'Supabase tekshirilmoqda...'
                : dbStatus.ok
                ? `Supabase LIVE · ${dbStatus.activeCount} faol kod`
                : 'Supabase XATO'}
            </span>

            {view === 'admin' && adminUser ? (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => { setAdminUser(null); setView('student') }}
              >
                Chiqish ({adminUser.name})
              </button>
            ) : stage !== 'exam' ? (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setView(view === 'login' ? 'student' : 'login')}
              >
                {view === 'login' ? '← O‘quvchi kirishi' : 'Xodimlar kirishi'}
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {!dbStatus.checking && !dbStatus.ok && (
        <div className="container" style={{ paddingBottom: 0 }}>
          <div className="alert alert-error">
            <div>
              <b>Supabase ulanish xatosi:</b> <span className="mono">{dbStatus.error}</span>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={loadAll}>Qayta tekshirish</button>
          </div>
        </div>
      )}

      {banner && (
        <div className="container" style={{ paddingBottom: 0 }}>
          <div className={`alert ${banner.type === 'err' ? 'alert-error' : 'alert-ok'}`}>
            <span style={{ wordBreak: 'break-word' }}>{banner.text}</span>
            <button
              onClick={() => setBanner(null)}
              style={{ background: 'none', border: 0, color: 'inherit', cursor: 'pointer', fontWeight: 800 }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* STAFF LOGIN */}
      {view === 'login' && (
        <main className="container-narrow">
          <form className="card" onSubmit={handleStaffLogin}>
            <div style={{ textAlign: 'center', marginBottom: 18 }}>
              <Logo />
              <h1 className="serif" style={{ fontSize: 28, margin: '14px 0 4px' }}>Xodimlar Paneli</h1>
              <p className="mut" style={{ margin: 0 }}>Kod yaratish, jonli nazorat (CCTV) va natijalar.</p>
            </div>

            <label className="label">Login</label>
            <input value={loginUser} onChange={(e) => setLoginUser(e.target.value)} placeholder="rahbar" />

            <label className="label" style={{ marginTop: 12 }}>Parol</label>
            <input type="password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} placeholder="••••••••" />

            {loginErr && <div className="alert alert-error" style={{ marginTop: 12 }}>{loginErr}</div>}

            <button type="submit" className="btn btn-full" style={{ marginTop: 16 }}>Kirish</button>
            <button type="button" className="btn btn-ghost btn-full" style={{ marginTop: 8 }} onClick={() => setView('student')}>
              Orqaga
            </button>
          </form>
        </main>
      )}

      {/* ADMIN PANEL */}
      {view === 'admin' && adminUser && (
        <main className="container">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
            <div>
              <h1 className="serif" style={{ fontSize: 30, margin: 0 }}>Super Admin — Nazorat & Kodlar</h1>
              <p className="mut" style={{ margin: '4px 0 0' }}>
                {adminUser.name} · {adminUser.role} · Imtiyoz so'rovlari: {pendingAccCount} ta kutilmoqda
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-ghost btn-sm" onClick={loadAll}>
                Yangilash / Test Connection
              </button>
              <button className="btn btn-red btn-sm" disabled={adminBusy} onClick={clearTestData}>
                Test ma'lumotni tozalash
              </button>
            </div>
          </div>

          <div className="kpi-grid">
            <div className="kpi">
              <div className="kpi-label">Faol kodlar</div>
              <div className="kpi-val" style={{ color: 'var(--green)' }}>{activeCodes.length}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label">Jarayonda (Live)</div>
              <div className="kpi-val">{inProgressCount}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label">PASS (≥60% Eng & Math)</div>
              <div className="kpi-val" style={{ color: 'var(--green)' }}>{passedCount}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label">FAIL</div>
              <div className="kpi-val" style={{ color: failedCount ? 'var(--red)' : '#fff' }}>{failedCount}</div>
            </div>
          </div>

          <div className="tabs" style={{ marginTop: 16 }}>
            {[
              ['codes', 'Kodlar & Guruhlar'],
              ['cctv', `CCTV Nazorat (${attempts.length})`],
              ['results', 'Natijalar & CSV'],
              ['accommodations', `Imtiyozlar (${pendingAccCount})`],
              ['test', 'Test Myself'],
            ].map(([id, label]) => (
              <button
                key={id}
                className={`tab ${adminTab === id ? 'active' : ''}`}
                onClick={() => setAdminTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {adminTab === 'codes' && (
            <div className="grid-admin">
              <section className="card">
                <h2 style={{ fontSize: 17, margin: '0 0 10px' }}>1. Imtihonni tanlang</h2>
                <div style={{ display: 'grid', gap: 8 }}>
                  {exams.map((ex) => (
                    <button
                      key={ex.id}
                      onClick={() => setSelExamId(ex.id)}
                      style={{
                        textAlign: 'left',
                        padding: 12,
                        borderRadius: 12,
                        border: `1px solid ${selExamId === ex.id ? 'var(--green)' : 'var(--line)'}`,
                        background: selExamId === ex.id ? 'rgba(60, 184, 92, 0.12)' : 'var(--input-bg)',
                        color: '#fff',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--green)' }}>{ex.level}</div>
                      <div style={{ fontWeight: 800, marginTop: 2 }}>{ex.title}</div>
                      <div className="mut" style={{ fontSize: 12, marginTop: 2 }}>
                        R {ex.reading_count} · W {ex.writing_count} · M {ex.math_count} · {ex.duration_min} min
                      </div>
                    </button>
                  ))}
                </div>

                <div style={{ borderTop: '1px solid var(--line)', marginTop: 18, paddingTop: 14 }}>
                  <h3 style={{ fontSize: 15, margin: '0 0 6px' }}>Guruhlar</h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                    {allGroups.map((g) => (
                      <button
                        key={g}
                        onClick={() => setSelGroup(g)}
                        className={`chip ${selGroup === g ? 'chip-green' : ''}`}
                        style={{ cursor: 'pointer' }}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      value={newGroupInput}
                      onChange={(e) => setNewGroupInput(e.target.value)}
                      placeholder="Yangi guruh (masalan: Pre-33)"
                    />
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        const v = newGroupInput.trim()
                        if (!v) return
                        setCustomGroups((prev) => (prev.includes(v) ? prev : [...prev, v]))
                        setSelGroup(v)
                        setNewGroupInput('')
                      }}
                    >
                      + Qo‘shish
                    </button>
                  </div>
                </div>
              </section>

              <section className="card">
                <h2 style={{ fontSize: 18, margin: 0 }}>2. Real-time kod generatori</h2>
                <p className="mut" style={{ margin: '4px 0 14px' }}>
                  Tanlangan: <b style={{ color: '#fff' }}>{selGroup}</b> · <b style={{ color: 'var(--green)' }}>{selExamId}</b>
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="label">Guruh</label>
                    <select value={selGroup} onChange={(e) => setSelGroup(e.target.value)}>
                      {allGroups.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Imtihon</label>
                    <select value={selExamId} onChange={(e) => setSelExamId(e.target.value)}>
                      {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.title} ({ex.level})</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
                  <button className="btn" disabled={adminBusy} onClick={() => generateCodesBatch(1)}>+1 Kod yaratish</button>
                  <button className="btn" disabled={adminBusy} onClick={() => generateCodesBatch(5)}>+5 Kod yaratish</button>
                  <button className="btn" disabled={adminBusy} onClick={() => generateCodesBatch(10)}>+10 Kod yaratish</button>
                </div>

                {justGenerated.length > 0 && (
                  <div className="subcard" style={{ marginTop: 14, borderColor: 'var(--green)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <b style={{ color: 'var(--green)', fontSize: 13 }}>Yangi yaratilgan kodlar ({justGenerated.length}):</b>
                      <button className="btn btn-ghost btn-sm" onClick={() => copyText(justGenerated.join('\n'), 'Barcha yangi kodlar')}>
                        Hammasini nusxalash
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                      {justGenerated.map((c) => (
                        <button key={c} className="chip chip-green mono" style={{ cursor: 'pointer', fontSize: 13, padding: '6px 12px' }} onClick={() => copyText(c, 'Kod')}>
                          {c} ❐
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ borderTop: '1px solid var(--line)', marginTop: 20, paddingTop: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <h3 style={{ margin: 0, fontSize: 16 }}>Faol kodlar (Supabase: {filteredActiveCodes.length})</h3>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <select value={codeFilterGroup} onChange={(e) => setCodeFilterGroup(e.target.value)} style={{ width: 'auto', padding: '6px 10px' }}>
                        <option value="all">Barcha guruhlar</option>
                        {allGroups.map((g) => <option key={g} value={g}>{g}</option>)}
                      </select>
                      <select value={codeFilterExam} onChange={(e) => setCodeFilterExam(e.target.value)} style={{ width: 'auto', padding: '6px 10px' }}>
                        <option value="all">Barcha imtihonlar</option>
                        {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.title}</option>)}
                      </select>
                    </div>
                  </div>

                  <div style={{ maxHeight: 360, overflowY: 'auto', marginTop: 12, display: 'grid', gap: 8 }}>
                    {filteredActiveCodes.length === 0 ? (
                      <p className="mut">Bu filtr bo‘yicha faol kod yo‘q.</p>
                    ) : (
                      filteredActiveCodes.map((c) => (
                        <div
                          key={c.code}
                          className="subcard"
                          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '10px 14px' }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <span className="mono" style={{ fontWeight: 800, fontSize: 15, color: '#fff' }}>{c.code}</span>
                            <span className="chip">{c.group_name || '—'}</span>
                            <span className="chip chip-green">{c.exam_id}</span>
                          </div>
                          <button className="btn btn-ghost btn-sm" onClick={() => copyText(c.code, 'Kod')}>
                            Nusxalash
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}

          {adminTab === 'cctv' && (
            <section className="card" style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 20 }}>CCTV — Jonli Nazorat (har 3s yangilanadi)</h2>
                  <p className="mut" style={{ margin: '2px 0 0' }}>Kamera + Ekran rasmlari (10s), mikrofon %, ogohlantirishlar va PASS/FAIL.</p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={loadAll}>Yangilash / Refresh CCTV</button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10, marginTop: 14 }}>
                <input value={cctvSearch} onChange={(e) => setCctvSearch(e.target.value)} placeholder="Qidiruv: ism, guruh, kod..." />
                <select value={cctvGroupFilter} onChange={(e) => setCctvGroupFilter(e.target.value)}>
                  <option value="all">Barcha guruhlar</option>
                  {allGroups.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
                <select value={cctvExamFilter} onChange={(e) => setCctvExamFilter(e.target.value)}>
                  <option value="all">Barcha imtihonlar</option>
                  {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.title}</option>)}
                </select>
              </div>

              <div className="grid-cards">
                {filteredAttempts.length === 0 ? (
                  <p className="mut">Hozircha urinishlar yo‘q.</p>
                ) : (
                  filteredAttempts.map((a) => {
                    const warnLen = Array.isArray(a.warnings) ? a.warnings.length : 0
                    const ansLen = a.answers && typeof a.answers === 'object' ? Object.keys(a.answers).length : 0
                    return (
                      <button
                        key={a.id}
                        onClick={() => setSelectedAttempt(a)}
                        className="subcard"
                        style={{
                          textAlign: 'left',
                          cursor: 'pointer',
                          borderColor: selectedAttempt?.id === a.id ? 'var(--green)' : 'var(--line)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <b style={{ fontSize: 15, color: '#fff' }}>{a.student_name}</b>
                          {renderPassFailBadge(a)}
                        </div>
                        <div className="mut" style={{ fontSize: 12, marginTop: 4 }}>
                          {a.group_name} · <span className="mono">{a.code}</span> · {a.exam_id}
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 8 }}>
                          <div style={{ borderRadius: 8, overflow: 'hidden', background: '#0F1815', border: '1px solid var(--line)', height: 90, position: 'relative' }}>
                            <span className="mut" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 10 }}>Cam...</span>
                            <img
                              src={getSnapshotUrl(a.id, 'latest.jpg')}
                              alt="Cam"
                              style={{ position: 'relative', width: '100%', height: '100%', objectFit: 'cover', opacity: 0, transition: 'opacity 0.2s' }}
                              onLoad={(e) => { e.currentTarget.style.opacity = '1' }}
                              onError={(e) => { e.currentTarget.style.opacity = '0' }}
                            />
                          </div>
                          <div style={{ borderRadius: 8, overflow: 'hidden', background: '#0F1815', border: '1px solid var(--line)', height: 90, position: 'relative' }}>
                            <span className="mut" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 10 }}>Screen...</span>
                            <img
                              src={getSnapshotUrl(a.id, 'screen.jpg')}
                              alt="Screen"
                              style={{ position: 'relative', width: '100%', height: '100%', objectFit: 'cover', opacity: 0, transition: 'opacity 0.2s' }}
                              onLoad={(e) => { e.currentTarget.style.opacity = '1' }}
                              onError={(e) => { e.currentTarget.style.opacity = '0' }}
                            />
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 12 }}>
                          <span>Javoblar: <b>{ansLen}/10</b></span>
                          <span style={{ color: warnLen > 0 ? '#FF9497' : 'var(--muted)', fontWeight: 700 }}>
                            Ogohlantirish: {warnLen}/3
                          </span>
                        </div>
                        <div className="mut" style={{ fontSize: 11, marginTop: 6 }}>
                          {a.device_fingerprint || 'Web'}
                        </div>
                      </button>
                    )
                  })
                )}
              </div>

              {selectedAttempt && (
                <div className="subcard" style={{ marginTop: 16, borderColor: 'var(--green)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <b>{selectedAttempt.student_name} — To‘liq Log ({selectedAttempt.code})</b>
                      {selectedAttempt.status === 'in_progress' && (
                        <span className={`chip ${rtcStatus === 'live' ? 'chip-green' : rtcStatus === 'connecting' ? 'chip-amber' : 'chip-red'}`}>
                          {rtcStatus === 'live' ? '● JONLI VIDEO (0ms WebRTC)' : rtcStatus === 'connecting' ? 'WebRTC ulanmoqda...' : 'Snapshot rejimi'}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {selectedAttempt.status === 'in_progress' && (
                        <button className="btn btn-ghost btn-sm" onClick={() => setRtcMuted((m) => !m)}>
                          {rtcMuted ? '🔇 Ovozni yoqish' : '🔊 Ovoz yoqilgan'}
                        </button>
                      )}
                      <button className="btn btn-ghost btn-sm" onClick={() => setSelectedAttempt(null)}>Yopish</button>
                    </div>
                  </div>
                  <div className="mut" style={{ marginTop: 6 }}>
                    Guruh: {selectedAttempt.group_name} · Imtihon: {selectedAttempt.exam_id} · Holat: {selectedAttempt.status} · {renderPassFailBadge(selectedAttempt)}
                  </div>
                  <div className="mut" style={{ marginTop: 4 }}>
                    Qurilma / Cam / Mic / Screen: {selectedAttempt.device_fingerprint || '—'}
                  </div>

                  {selectedAttempt.status === 'in_progress' && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10, marginTop: 12 }}>
                      <video
                        ref={adminCamVideoRef}
                        autoPlay
                        playsInline
                        muted
                        style={{ width: '100%', borderRadius: 8, border: '1px solid var(--green)', background: '#0F1815', minHeight: 140, objectFit: 'cover' }}
                      />
                      <video
                        ref={adminScreenVideoRef}
                        autoPlay
                        playsInline
                        muted
                        style={{ width: '100%', borderRadius: 8, border: '1px solid var(--green)', background: '#0F1815', minHeight: 140, objectFit: 'contain' }}
                      />
                      <audio ref={adminAudioRef} autoPlay muted={rtcMuted} style={{ display: 'none' }} />
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10, marginTop: 12 }}>
                    <img
                      src={getSnapshotUrl(selectedAttempt.id, 'latest.jpg')}
                      alt="Webcam"
                      style={{ width: '100%', borderRadius: 8, border: '1px solid var(--line)', opacity: 0 }}
                      onLoad={(e) => { e.currentTarget.style.opacity = '1' }}
                      onError={(e) => { e.currentTarget.style.opacity = '0' }}
                    />
                    <img
                      src={getSnapshotUrl(selectedAttempt.id, 'screen.jpg')}
                      alt="Screen"
                      style={{ width: '100%', borderRadius: 8, border: '1px solid var(--line)', opacity: 0 }}
                      onLoad={(e) => { e.currentTarget.style.opacity = '1' }}
                      onError={(e) => { e.currentTarget.style.opacity = '0' }}
                    />
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <b style={{ fontSize: 13 }}>Ogohlantirishlar:</b>
                    {(!Array.isArray(selectedAttempt.warnings) || selectedAttempt.warnings.length === 0) ? (
                      <p className="mut">Ogohlantirish yo‘q.</p>
                    ) : (
                      selectedAttempt.warnings.map((w, idx) => (
                        <div key={idx} className="mono" style={{ fontSize: 12, marginTop: 4, color: '#FF9497' }}>
                          {w.at || ''} — {w.reason || JSON.stringify(w)}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {adminTab === 'results' && (
            <section className="card" style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 20 }}>Natijalar (Faqat xodimlar uchun)</h2>
                  <p className="mut" style={{ margin: '2px 0 0' }}>
                    Qoida: English = (Reading + Writing) / 2 ≥ 60% VA Math ≥ 60% → PASS.
                  </p>
                </div>
                <button className="btn btn-sm" onClick={copyAttemptsCsv}>CSV nusxalash</button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>O‘quvchi</th>
                      <th>Guruh / Kod</th>
                      <th>Imtihon</th>
                      <th>English %</th>
                      <th>Math %</th>
                      <th>Natija</th>
                      <th>Ogohlantirish</th>
                      <th>Holat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAttempts.map((a) => (
                      <tr key={a.id}>
                        <td><b>{a.student_name}</b></td>
                        <td>
                          <div>{a.group_name}</div>
                          <div className="mono mut" style={{ fontSize: 11 }}>{a.code}</div>
                        </td>
                        <td>{a.exam_id}</td>
                        <td><b>{a.english_pct ?? '—'}%</b></td>
                        <td><b>{a.math_pct ?? '—'}%</b></td>
                        <td>{renderPassFailBadge(a)}</td>
                        <td>{Array.isArray(a.warnings) ? a.warnings.length : 0}/3</td>
                        <td><span className="chip">{a.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {adminTab === 'accommodations' && (
            <section className="card" style={{ marginTop: 16 }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>Imtiyoz so‘rovlari</h2>
              <p className="mut" style={{ margin: '4px 0 14px' }}>
                Default: hamma o‘quvchi uchun bir xil shart. Faqat admin tasdiqlasa qo‘llanadi.
              </p>
              {accommodations.length === 0 ? (
                <p className="mut">Hozircha imtiyoz so‘rovlari yo‘q.</p>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {accommodations.map((acc) => (
                    <div key={acc.id} className="subcard" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <b>{acc.student_name}</b>{' '}
                        <span className={`chip ${acc.status === 'approved' ? 'chip-green' : acc.status === 'rejected' ? 'chip-red' : 'chip-amber'}`}>
                          {acc.status}
                        </span>
                        <div className="mut" style={{ marginTop: 4 }}>Sabab: {acc.reason}</div>
                      </div>
                      {acc.status === 'pending' && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button className="btn btn-sm" onClick={() => decideAccommodation(acc.id, 'approved')}>Tasdiqlash</button>
                          <button className="btn btn-red btn-sm" onClick={() => decideAccommodation(acc.id, 'rejected')}>Rad etish</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {adminTab === 'test' && (
            <section className="card" style={{ marginTop: 16, maxWidth: 620 }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>Test Myself (Kod kuymaydi)</h2>
              <p className="mut" style={{ margin: '6px 0 14px' }}>
                Imtihon interfeysini o‘quvchi sifatida sinab ko‘ring. Haqiqiy kod ishlatilmaydi.
              </p>
              <label className="label">Imtihonni tanlang</label>
              <select value={selExamId} onChange={(e) => setSelExamId(e.target.value)}>
                {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.title} ({ex.level})</option>)}
              </select>
              <button
                className="btn"
                style={{ marginTop: 14 }}
                onClick={() => {
                  const ex = exams.find((x) => x.id === selExamId) || exams[0]
                  setTestMode(true)
                  setSession({
                    attemptId: null,
                    code: 'TEST-PREVIEW',
                    name: 'Admin Preview',
                    group: selGroup,
                    exam: ex,
                    built: null,
                    isTest: true,
                  })
                  setView('student')
                  setStage('validated')
                }}
              >
                Test rejimini boshlash
              </button>
            </section>
          )}
        </main>
      )}

      {/* STUDENT VIEW */}
      {view === 'student' && (
        <>
          {stage === 'landing' && (
            <main className="container-narrow">
              <div className="card">
                <div style={{ textAlign: 'center', marginBottom: 18 }}>
                  <Logo />
                  <h1 className="serif" style={{ fontSize: 30, margin: '14px 0 4px' }}>Imtihonga Kirish</h1>
                  <p className="mut" style={{ margin: 0 }}>
                    Guruh, to‘liq ism va bir martalik kodni kiriting.
                  </p>
                </div>

                <label className="label">Guruh</label>
                <select value={stGroup} onChange={(e) => setStGroup(e.target.value)}>
                  {allGroups.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>

                <label className="label" style={{ marginTop: 12 }}>To‘liq Ism Familiya</label>
                <input
                  value={stName}
                  onChange={(e) => setStName(e.target.value)}
                  placeholder="Ali Valiyev"
                />

                <label className="label" style={{ marginTop: 12 }}>Bir martalik kod</label>
                <input
                  className="mono"
                  style={{ textTransform: 'uppercase' }}
                  value={stCode}
                  onChange={(e) => setStCode(e.target.value.toUpperCase())}
                  placeholder="JAMALS-XXXXX"
                />

                <label
                  className="subcard"
                  style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 14, cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={wantAccom}
                    onChange={(e) => setWantAccom(e.target.checked)}
                    style={{ width: 16, height: 16, marginTop: 2 }}
                  />
                  <span>
                    <b style={{ fontSize: 13 }}>Imtiyoz so‘rash (ixtiyoriy)</b>
                    <span className="mut" style={{ display: 'block', fontSize: 12 }}>
                      Hamma bilan bir xil shart — faqat admin tasdiqlasa qo‘llanadi.
                    </span>
                  </span>
                </label>

                {wantAccom && (
                  <textarea
                    rows={3}
                    style={{ marginTop: 10 }}
                    value={accomReason}
                    onChange={(e) => setAccomReason(e.target.value)}
                    placeholder="Sababini yozing..."
                  />
                )}

                {stErr && <div className="alert alert-error" style={{ marginTop: 14 }}>{stErr}</div>}

                <button className="btn btn-full" style={{ marginTop: 16 }} disabled={stBusy} onClick={validateStudentCode}>
                  {stBusy ? 'Tekshirilmoqda...' : 'Kodni tekshirish / Boshlash'}
                </button>
              </div>
            </main>
          )}

          {stage === 'validated' && session && (
            <main className="container-narrow">
              <div className="card" style={{ textAlign: 'center' }}>
                <Logo />
                <h1 className="serif" style={{ fontSize: 28, margin: '14px 0 4px' }}>
                  {testMode ? 'Test Preview' : 'Kod Tasdiqlandi'}
                </h1>
                <p className="mut" style={{ margin: 0 }}>
                  <b style={{ color: '#fff' }}>{session.name}</b> · {session.group}
                </p>

                <div className="subcard" style={{ marginTop: 16 }}>
                  <div className="kpi-label">Sizning imtihoningiz</div>
                  <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{session.exam?.title}</div>
                  <div className="mut" style={{ marginTop: 4 }}>
                    {session.exam?.level} · 10 savol (Reading + Writing + Math) · 20 daqiqa
                  </div>
                </div>

                {!testMode && (
                  <p className="mut" style={{ marginTop: 12 }}>
                    "Davom etish" tugmasini bosgandan so‘ng kod kuydiriladi (<span className="mono">{session.code}</span>).
                  </p>
                )}

                {stErr && <div className="alert alert-error" style={{ marginTop: 12 }}>{stErr}</div>}

                <button className="btn btn-full" style={{ marginTop: 16 }} disabled={stBusy} onClick={burnAndPrepareExam}>
                  {stBusy ? 'Tayyorlanmoqda...' : 'Davom etish →'}
                </button>
                <button className="btn btn-ghost btn-full" style={{ marginTop: 8 }} onClick={resetToLanding}>
                  Orqaga
                </button>
              </div>
            </main>
          )}

          {stage === 'check' && session && (
            <main className="container-mid">
              <div className="card">
                <h1 className="serif" style={{ fontSize: 28, margin: 0 }}>Majburiy Nazorat Tekshiruvi</h1>
                <p className="mut" style={{ margin: '4px 0 16px' }}>
                  {session.name} · {session.group} · <span className="mono">{session.code}</span>
                </p>

                <div style={{ display: 'grid', gap: 8 }}>
                  <div className="subcard" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>1. Kamera, AI Yuz Tekshiruvi va Mikrofon (Majburiy)</span>
                    <span className={`chip ${camOk && faceVerified && micOk ? 'chip-green' : 'chip-red'}`}>
                      {camOk && faceVerified && micOk ? 'YUZ + MIC TAYYOR ✓' : camOk ? faceCheckMsg : 'RUXSAT KERAK'}
                    </span>
                  </div>
                  {camOk && (
                    <div className="subcard" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                      <video
                        ref={checkVideoRef}
                        autoPlay
                        muted
                        playsInline
                        style={{ width: 180, height: 135, borderRadius: 10, objectFit: 'cover', border: `2px solid ${faceVerified ? 'var(--green)' : 'var(--red)'}`, background: '#0F1815' }}
                      />
                      <div style={{ flex: 1, minWidth: 180 }}>
                        <b style={{ color: faceVerified ? 'var(--green)' : '#FF9497' }}>{faceCheckMsg}</b>
                        <p className="mut" style={{ margin: '6px 0 0', fontSize: 12 }}>
                          Kamerangizda qulf belgisi yoki qora ekran bo‘lsa, AI ruxsat bermaydi. Yuzingiz aniq ko‘rinishi shart.
                        </p>
                      </div>
                    </div>
                  )}
                  {!mobileDevice && (
                    <div className="subcard" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>2. Butun Ekran Ulashish / Entire Screen (Majburiy)</span>
                      <span className={`chip ${screenOk ? 'chip-green' : 'chip-red'}`}>
                        {screenOk ? 'TAYYOR ✓' : 'ULASHILMAGAN'}
                      </span>
                    </div>
                  )}
                  <div className="subcard" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>3. Bir nechta monitor</span>
                    <span className={`chip ${window.screen?.isExtended ? 'chip-red' : 'chip-green'}`}>
                      {window.screen?.isExtended ? 'ANIQLANDI (LOG QILINADI)' : '1 MONITOR ✓'}
                    </span>
                  </div>
                </div>

                {checkErr && <div className="alert alert-error" style={{ marginTop: 12 }}>{checkErr}</div>}

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
                  <button className="btn btn-ghost" onClick={requestMandatoryCamAndMic}>
                    {camOk && micOk ? 'Kamera + Mikrofon ✓' : '1. Kamera + Mikrofonni yoqish'}
                  </button>
                  {!mobileDevice && (
                    <button className="btn btn-ghost" onClick={requestMandatoryScreenShare}>
                      {screenOk ? 'Entire Screen ✓' : '2. Butun ekranni ulashish'}
                    </button>
                  )}
                </div>

                <button
                  className="btn btn-full"
                  style={{ marginTop: 18 }}
                  disabled={!readyForRules}
                  onClick={() => setStage('rules')}
                >
                  {readyForRules ? 'Qoidalarga o‘tish →' : 'Boshlash uchun barcha ruxsatlarni bering'}
                </button>
              </div>
            </main>
          )}

          {stage === 'rules' && session && (
            <main className="container-mid">
              <div className="card">
                <h1 className="serif" style={{ fontSize: 28, margin: 0 }}>Imtihon Qoidalari</h1>
                <ul className="mut" style={{ marginTop: 14, paddingLeft: 20, display: 'grid', gap: 8 }}>
                  <li><b style={{ color: '#fff' }}>3 ta ogohlantirish = avtomatik topshirish (FAIL).</b> Alt+Tab, oyna/desktop almashtirish, ikkinchi tab, to‘liq ekrandan chiqish, kamera/ekran o‘chirish va nusxalash qayd etiladi.</li>
                  <li>Kamera va butun ekran rasmlari har 10 soniyada ustoz CCTV paneliga yuboriladi.</li>
                  <li>Kompyuterda to‘liq ekrandan chiqilsa, qaytib kirmaguncha savollar bloklanadi.</li>
                  <li>Savollar va javob variantlari har bir o‘quvchi uchun tasodifiy tartibda beriladi.</li>
                  <li>Natija va to‘g‘ri javoblar o‘quvchiga ko‘rsatilmaydi — faqat ustoz ko‘radi.</li>
                </ul>
                <button className="btn btn-full" style={{ marginTop: 18 }} onClick={enterFullscreenAndBegin}>
                  Qabul qilaman — Imtihonni boshlash
                </button>
              </div>
            </main>
          )}

          {stage === 'exam' && session?.built && (
            <main className="container" style={{ userSelect: 'none' }}>
              <video ref={videoRef} muted playsInline style={{ position: 'fixed', bottom: 0, right: 0, width: 2, height: 2, opacity: 0.01, pointerEvents: 'none' }} />
              <video ref={screenVideoRef} muted playsInline style={{ position: 'fixed', bottom: 0, right: 0, width: 2, height: 2, opacity: 0.01, pointerEvents: 'none' }} />

              {flashReason && (
                <div className="warn-overlay">
                  <div style={{ textAlign: 'center', color: '#fff' }}>
                    <div style={{ fontSize: 42, fontWeight: 800 }}>OGOHLANTIRISH {warnings.length}/3</div>
                    <div className="mono" style={{ fontSize: 18, marginTop: 8 }}>{flashReason}</div>
                    <div style={{ marginTop: 8 }}>
                      {warnings.length >= 2 ? 'Keyingi qoidabuzarlik = avtomatik topshirish!' : 'Javoblar 6 soniyaga qulflandi.'}
                    </div>
                  </div>
                </div>
              )}

              {fsBlockedOverlay && !flashReason && (
                <div className="modal-backdrop" style={{ zIndex: 58, backdropFilter: 'blur(8px)' }}>
                  <div className="card" style={{ maxWidth: 440, width: '100%', textAlign: 'center', borderColor: 'var(--red)' }}>
                    <h2 style={{ margin: '0 0 8px', color: '#FF9497' }}>To‘liq ekrandan chiqdingiz!</h2>
                    <p className="mut">
                      Imtihonni davom ettirish uchun to‘liq ekran (Fullscreen) rejimiga qayting.
                    </p>
                    <button
                      className="btn btn-full"
                      style={{ marginTop: 14 }}
                      onClick={() =>
                        document.documentElement
                          .requestFullscreen()
                          .then(() => { setFsOk(true); setFsBlockedOverlay(false) })
                          .catch(() => {})
                      }
                    >
                      Fullscreen ga qaytish
                    </button>
                  </div>
                </div>
              )}

              <div className="card" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: timeLeft < 120 ? '#FF9497' : '#fff' }}>
                  ⏱ {mm}:{ss}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>
                  Savol {curIdx + 1}/{session.built.length} · {session.name} · {session.group}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className={`chip ${camOk ? 'chip-green' : 'chip-red'}`}>{camOk ? 'CAM ON' : 'CAM OFF'}</span>
                  <span className={`chip ${micOk ? 'chip-green' : 'chip-red'}`}>{micOk ? `MIC: ${micLevel}%` : 'MIC OFF'}</span>
                  {!mobileDevice && (
                    <span className={`chip ${screenOk ? 'chip-green' : 'chip-red'}`}>{screenOk ? 'SCREEN ON' : 'SCREEN OFF'}</span>
                  )}
                  <span className={`chip ${warnings.length ? 'chip-red' : 'chip-green'}`}>
                    Ogohlantirish: {warnings.length}/3
                  </span>
                </div>
              </div>

              <div style={{ height: 6, background: 'var(--input-bg)', borderRadius: 999, marginTop: 10, overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${(Object.keys(answers).length / session.built.length) * 100}%`,
                    background: 'var(--green)',
                    transition: 'width 0.2s',
                  }}
                />
              </div>

              <div className="grid-exam">
                <section className="card" style={{ position: 'relative', overflow: 'hidden' }}>
                  <div
                    className="mono"
                    style={{
                      position: 'absolute',
                      pointerEvents: 'none',
                      opacity: 0.22,
                      fontSize: 11,
                      color: 'var(--muted)',
                      transform: 'rotate(-14deg)',
                      whiteSpace: 'nowrap',
                      ...[
                        { top: '14%', left: '8%' },
                        { top: '55%', left: '35%' },
                        { top: '24%', left: '52%' },
                        { top: '72%', left: '10%' },
                      ][wmPos],
                    }}
                  >
                    {session.name} · {session.code} · JAMALS IMTIHON
                  </div>

                  {(() => {
                    const q = session.built[curIdx]
                    return (
                      <>
                        <div className="chip chip-green">{q.sec} · {q.topic}</div>
                        {q.passage && (
                          <div className="subcard" style={{ borderLeft: '4px solid var(--green)', marginTop: 14, fontSize: 15, lineHeight: 1.6 }}>
                            {q.passage}
                          </div>
                        )}
                        <h2 style={{ fontSize: 20, margin: '14px 0 16px', lineHeight: 1.4 }}>{q.q}</h2>

                        <div style={{ display: 'grid', gap: 10 }}>
                          {q.shuffledOpts.map((optText, i) => (
                            <button
                              key={i}
                              disabled={locked || fsBlockedOverlay}
                              onClick={() => setAnswers((prev) => ({ ...prev, [curIdx]: i }))}
                              className={`opt-btn ${answers[curIdx] === i ? 'selected' : ''}`}
                            >
                              <span className="mono" style={{ color: 'var(--green)', fontWeight: 800 }}>
                                {'ABCD'[i]}.
                              </span>
                              <span>{optText}</span>
                            </button>
                          ))}
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
                          <button
                            className="btn btn-ghost"
                            disabled={curIdx === 0}
                            onClick={() => setCurIdx((v) => Math.max(0, v - 1))}
                          >
                            ← Oldingi
                          </button>
                          <button
                            className="btn"
                            disabled={curIdx === session.built.length - 1}
                            onClick={() => setCurIdx((v) => Math.min(session.built.length - 1, v + 1))}
                          >
                            Keyingi →
                          </button>
                          <button
                            className={`btn ${flagged[curIdx] ? '' : 'btn-ghost'}`}
                            onClick={() => setFlagged((prev) => ({ ...prev, [curIdx]: !prev[curIdx] }))}
                          >
                            {flagged[curIdx] ? '★ Belgilangan' : '☆ Belgilash'}
                          </button>
                          <button
                            className="btn btn-red"
                            style={{ marginLeft: 'auto' }}
                            onClick={() => setConfirmSubmit(true)}
                          >
                            Topshirish / Submit
                          </button>
                        </div>
                      </>
                    )
                  })()}
                </section>

                <aside className="card" style={{ alignSelf: 'start' }}>
                  <div className="kpi-label">Savollar</div>
                  <div className="q-nav-grid">
                    {session.built.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setCurIdx(i)}
                        className={`q-dot ${i === curIdx ? 'current' : ''} ${
                          answers[i] !== undefined ? 'answered' : flagged[i] ? 'flagged' : ''
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                  <div className="mut" style={{ marginTop: 14, fontSize: 12 }}>
                    Javob berildi: <b style={{ color: '#fff' }}>{Object.keys(answers).length}/{session.built.length}</b>
                    <br />
                    Belgilangan: <b style={{ color: '#fff' }}>{Object.values(flagged).filter(Boolean).length}</b>
                  </div>
                  {!fsOk && (
                    <button
                      className="btn btn-ghost btn-sm btn-full"
                      style={{ marginTop: 12 }}
                      onClick={() =>
                        document.documentElement
                          .requestFullscreen()
                          .then(() => { setFsOk(true); setFsBlockedOverlay(false) })
                          .catch(() => {})
                      }
                    >
                      Fullscreen yoqish
                    </button>
                  )}
                </aside>
              </div>

              {confirmSubmit && (
                <div className="modal-backdrop">
                  <div className="card" style={{ maxWidth: 420, width: '100%' }}>
                    <h3 style={{ margin: '0 0 8px', fontSize: 22 }}>Imtihonni topshirasizmi?</h3>
                    <p className="mut">
                      {Object.keys(answers).length}/{session.built.length} ta savolga javob berildi. Topshirgandan so‘ng o‘zgartirib bo‘lmaydi.
                    </p>
                    <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                      <button
                        className="btn"
                        style={{ flex: 1 }}
                        onClick={() => { setConfirmSubmit(false); finishExam(false) }}
                      >
                        Ha, topshirish
                      </button>
                      <button
                        className="btn btn-ghost"
                        style={{ flex: 1 }}
                        onClick={() => setConfirmSubmit(false)}
                      >
                        Davom etish
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </main>
          )}

          {stage === 'done' && session && (
            <main className="container-narrow">
              <div className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 34, fontWeight: 800, color: 'var(--green)' }}>Topshirildi ✓</div>
                <p className="mut" style={{ margin: '4px 0 16px' }}>Imtihon muvaffaqiyatli yakunlandi.</p>
                <div className="subcard" style={{ textAlign: 'left' }}>
                  <div><b>O‘quvchi:</b> {session.name}</div>
                  <div style={{ marginTop: 4 }}><b>Guruh:</b> {session.group}</div>
                  <div style={{ marginTop: 4 }}><b>Imtihon:</b> {session.exam?.title}</div>
                  <div style={{ marginTop: 4 }}><b>Kod:</b> <span className="mono">{session.code}</span></div>
                  <div style={{ marginTop: 4 }}><b>Vaqt:</b> {submittedAt}</div>
                </div>
                <p className="mut" style={{ marginTop: 14 }}>
                  Kodingiz kuydi. Natijani faqat o‘qituvchingiz e’lon qiladi.
                </p>
                <button className="btn btn-full" style={{ marginTop: 14 }} onClick={resetToLanding}>
                  Bosh sahifaga qaytish
                </button>
              </div>
            </main>
          )}
        </>
      )}
    </div>
  )
                      }
