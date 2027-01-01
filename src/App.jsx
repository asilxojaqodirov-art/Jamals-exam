import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { supabase, GENERIC_STUDENT_ERROR } from './utils/supabaseClient'
import { buildBluebookExam, BUILTIN_BANK } from './data/questionBank'
import {
  isTauriApp,
  tauriInvoke,
  tauriListen,
  clearAllClipboards,
  evaluateJamalsResult,
  detectFaceInVideo,
  captureVideoDataUrl,
} from './utils/security'
import { connectStudentLiveKit, connectAdminLiveKit, requestOptimalCamAndMic } from './utils/livekitProctor'
import StaffPanel from './components/StaffPanel'

// Staff sign in through Supabase Auth; role and full_name come from app_metadata, which only the server can change.
const STAFF_ROLES = ['Admin', 'Proctor', 'Support', 'Teacher']
const TEACHERS = [{ name: 'Rahbar (Admin)' }, { name: 'Jamal Teacher' }]
// The only settings a student page needs; staff pages load the rest after sign-in.
const PUBLIC_CONFIG = ['SYS:SETTINGS', 'SYS:BANK', 'SYS:TEACHER_GROUPS']

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function genRandomCode() {
  let s = ''
  for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  return `JAMALS-${s}`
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
    gain.gain.value = 0.1
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.25)
  } catch {
    // ignore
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
          INTERNATIONAL ACADEMY
        </span>
      </span>
    </span>
  )
}

export default function App() {
  const [view, setView] = useState('student') // 'student' | 'staff-login' | 'staff'
  const [staffUser, setStaffUser] = useState(null)
  const [loginUser, setLoginUser] = useState('')
  const [loginPass, setLoginPass] = useState('')
  const [loginErr, setLoginErr] = useState('')

  // Shared DB state
  const [exams, setExams] = useState([])
  const [codes, setCodes] = useState([])
  const [attempts, setAttempts] = useState([])
  const [accommodations, setAccommodations] = useState([])
  const [customBank, setCustomBank] = useState([])
  const [teacherGroups, setTeacherGroups] = useState({ 'Pre-29': 'Jamal Teacher', 'TEST-1': 'Jamal Teacher' })
  const [auditLogs, setAuditLogs] = useState([])
  const [settings, setSettings] = useState({ breakMin: 10, cleanupDays: 14, livekitUrl: '', livekitToken: '' })

  // Student Flow State: 'landing' | 'validated' | 'check' | 'rules' | 'exam' | 'done'
  const [stage, setStage] = useState('landing')
  const [codeInput, setCodeInput] = useState('')
  const [validatedMeta, setValidatedMeta] = useState(null)
  const [selectedRosterName, setSelectedRosterName] = useState('')
  const [stErr, setStErr] = useState('')
  const [stBusy, setStBusy] = useState(false)

  // Exam session state
  const [session, setSession] = useState(null)
  const [stageIdx, setStageIdx] = useState(0) // index in session.stages (English Mod1 -> Mod2 -> Break -> Math Mod1 -> Mod2)
  const [curIdx, setCurIdx] = useState(0)
  const [answers, setAnswers] = useState({}) // keyed by `${stageKey}:${qIdx}`
  const [flagged, setFlagged] = useState({})
  const [timeLeft, setTimeLeft] = useState(0)
  const [warnings, setWarnings] = useState([])
  const [flashReason, setFlashReason] = useState('')
  const [locked, setLocked] = useState(false)
  const [fsBlockedOverlay, setFsBlockedOverlay] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [submittedAt, setSubmittedAt] = useState('')
  const [wmTick, setWmTick] = useState(0)
  const [broadcastBanner, setBroadcastBanner] = useState('')

  // Device / LiveKit / Whitelist check state
  const [camOk, setCamOk] = useState(false)
  const [micOk, setMicOk] = useState(false)
  const [screenOk, setScreenOk] = useState(false)
  const [micLevel, setMicLevel] = useState(0)
  const [micTested, setMicTested] = useState(false)
  const [faceSignature, setFaceSignature] = useState(null)
  const [checkErr, setCheckErr] = useState('')
  const [whitelistPendingApps, setWhitelistPendingApps] = useState([])
  const [whitelistConfirmModal, setWhitelistConfirmModal] = useState(false)
  const [extAppAlert, setExtAppAlert] = useState('')

  // Admin CCTV Live state
  const [selectedAttempt, setSelectedAttempt] = useState(null)
  const [rtcStatus, setRtcStatus] = useState('idle')
  const [rtcMuted, setRtcMuted] = useState(false)

  // Refs
  const videoRef = useRef(null)
  const checkVideoRef = useRef(null)
  const screenVideoRef = useRef(null)
  const adminCamVideoRef = useRef(null)
  const adminScreenVideoRef = useRef(null)
  const adminAudioRef = useRef(null)
  const camStreamRef = useRef(null)
  const micStreamRef = useRef(null)
  const screenStreamRef = useRef(null)
  const micAnalyserRef = useRef(null)
  const micLevelRef = useRef(0)
  const micSilentSecRef = useRef(0)
  const micSilentAlertsRef = useRef(0)
  const livekitRoomRef = useRef(null)

  const sessionRef = useRef(null)
  const stageRef = useRef('landing')
  const stageIdxRef = useRef(0)
  const curIdxRef = useRef(0)
  const answersRef = useRef({})
  const warningsRef = useRef([])
  const blurLogsRef = useRef([])
  const selfieMetaRef = useRef({})
  const finishedRef = useRef(false)
  const lastWarnRef = useRef(0)

  sessionRef.current = session
  stageRef.current = stage
  stageIdxRef.current = stageIdx
  curIdxRef.current = curIdx
  answersRef.current = answers
  warningsRef.current = warnings

  const loadAll = useCallback(async (asStaff = Boolean(staffUser)) => {
    if (!supabase) return
    try {
      const config = supabase.from('profiles').select('username, full_name').eq('role', 'config')
      const [exRes, prRes, cdRes, atRes, acRes] = await Promise.all([
        supabase.from('exams').select('*').order('id'),
        asStaff ? config : config.in('username', PUBLIC_CONFIG),
        ...(asStaff ? [
          supabase.from('exam_codes').select('*').order('created_at', { ascending: false }),
          supabase.from('attempts').select('*').order('started_at', { ascending: false }).limit(200),
          supabase.from('accommodations').select('*').order('id', { ascending: false }),
        ] : []),
      ])
      if (exRes.data) setExams(exRes.data)
      if (cdRes?.data) setCodes(cdRes.data)
      if (atRes?.data) {
        setAttempts(atRes.data)
        setSelectedAttempt((prev) => (prev ? atRes.data.find((x) => x.id === prev.id) || prev : null))
      }
      if (acRes?.data) setAccommodations(acRes.data)
      if (prRes.data) {
        prRes.data.forEach((p) => {
          try {
            const value = JSON.parse(p.full_name)
            if (p.username === 'SYS:SETTINGS') setSettings((s) => ({ ...s, ...value }))
            else if (p.username === 'SYS:BANK') setCustomBank(value || [])
            else if (p.username === 'SYS:TEACHER_GROUPS') setTeacherGroups(value || {})
            else if (p.username === 'SYS:AUDIT') setAuditLogs(value || [])
          } catch { /* ignore */ }
        })
      }
    } catch {
      // silent for students
    }
  }, [staffUser])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  // Realtime updates for Staff
  useEffect(() => {
    if (view !== 'staff' || !supabase) return
    const ch = supabase
      .channel('jamals-staff-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attempts' }, () => loadAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'exam_codes' }, () => loadAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'accommodations' }, () => loadAll())
      .subscribe()
    const poll = setInterval(loadAll, 5000)
    return () => {
      clearInterval(poll)
      supabase.removeChannel(ch)
    }
  }, [view, loadAll])

  async function saveSysConfig(username, value) {
    if (!supabase) return
    const payload = { username, role: 'config', full_name: JSON.stringify(value) }
    const { data: existing } = await supabase.from('profiles').select('id').eq('username', username).maybeSingle()
    if (existing) {
      await supabase.from('profiles').update(payload).eq('id', existing.id)
    } else {
      await supabase.from('profiles').insert(payload)
    }
  }

  const pushAudit = useCallback(async (action, detail) => {
    const entry = {
      at: new Date().toLocaleString(),
      by: staffUser?.full_name || 'System',
      action,
      detail,
    }
    setAuditLogs((prev) => {
      const next = [entry, ...prev].slice(0, 200)
      saveSysConfig('SYS:AUDIT', next)
      return next
    })
  }, [staffUser?.full_name])

  const stopMediaStreams = useCallback(() => {
    ;[camStreamRef, micStreamRef, screenStreamRef].forEach((r) => {
      if (r.current) {
        r.current.getTracks().forEach((t) => t.stop())
        r.current = null
      }
    })
    if (livekitRoomRef.current) {
      livekitRoomRef.current.disconnect?.()
      livekitRoomRef.current = null
    }
    setCamOk(false)
    setMicOk(false)
    setScreenOk(false)
  }, [])

  const finishExam = useCallback(async (forcedByCheat = false, customStatus = null) => {
    if (finishedRef.current) return
    finishedRef.current = true
    const sess = sessionRef.current
    const ans = answersRef.current
    const warns = warningsRef.current

    let rTot = 0, rCor = 0, wTot = 0, wCor = 0, mTot = 0, mCor = 0
    ;(sess?.stages || []).forEach((st) => {
      if (st.isBreak) return
      st.questions.forEach((q, qi) => {
        const chosen = ans[`${st.key}:${qi}`]
        const ok = chosen === q.correctIdx
        if (q.sec === 'Reading') { rTot++; if (ok) rCor++ }
        else if (q.sec === 'Writing') { wTot++; if (ok) wCor++ }
        else { mTot++; if (ok) mCor++ }
      })
    })

    const readingPct = rTot ? (rCor / rTot) * 100 : 0
    const writingPct = wTot ? (wCor / wTot) * 100 : 0
    const mathPct = mTot ? (mCor / mTot) * 100 : 0
    const status = customStatus || (forcedByCheat ? 'AUTO-SUBMIT FAIL (3 warnings)' : 'SUBMITTED')
    const ev = evaluateJamalsResult({ readingPct, writingPct, mathPct, status })

    const flatQuestions = (sess?.stages || []).filter((s) => !s.isBreak).flatMap((s) => s.questions)

    if (supabase && sess?.attemptId) {
      await supabase
        .from('attempts')
        .update({
          status,
          submitted_at: new Date().toISOString(),
          last_seen: new Date().toISOString(),
          english_pct: Number(ev.englishPct.toFixed(2)),
          math_pct: Number(ev.mathPct.toFixed(2)),
          passed: ev.passed,
          warnings: warns,
          answers: {
            responses: ans,
            meta: {
              readingPct: Number(readingPct.toFixed(2)),
              writingPct: Number(writingPct.toFixed(2)),
              totalPct: Number(ev.totalPct.toFixed(2)),
              level: sess.level,
              teacher: sess.teacher,
              examDate: sess.date,
              questionOrder: flatQuestions.slice(0, 40),
              blurLogs: blurLogsRef.current,
              micSilentAlerts: micSilentAlertsRef.current,
              ...selfieMetaRef.current,
            },
          },
        })
        .eq('id', sess.attemptId)
    }

    stopMediaStreams()
    setFsBlockedOverlay(false)
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    setSubmittedAt(new Date().toLocaleString())
    setStage('done')
    loadAll()
  }, [loadAll, stopMediaStreams])

  const triggerWarning = useCallback(async (reason, extra = {}) => {
    if (stageRef.current !== 'exam' || finishedRef.current) return
    const now = Date.now()
    if (extra.debounce && now - lastWarnRef.current < 1500) return
    if (extra.debounce) lastWarnRef.current = now

    const sess = sessionRef.current
    const curStage = sess?.stages?.[stageIdxRef.current]
    const curQ = curStage?.questions?.[curIdxRef.current]
    const questionId = curQ?.id || 'BREAK'
    const proofImg =
      captureVideoDataUrl(screenVideoRef.current, 480, 270, 0.45) ||
      captureVideoDataUrl(videoRef.current, 320, 240, 0.5)

    const entry = {
      reason,
      at: new Date().toLocaleTimeString(),
      questionId,
      processName: extra.processName || null,
      proofImg: proofImg || null,
    }
    const next = [...warningsRef.current, entry]
    warningsRef.current = next
    setWarnings(next)
    setFlashReason(reason)
    setLocked(true)
    playBeep()
    setTimeout(() => { setFlashReason(''); setLocked(false) }, 5000)

    if (supabase && sess?.attemptId) {
      await supabase
        .from('attempts')
        .update({
          warnings: next,
          status: next.length >= 3 ? 'AUTO-SUBMIT FAIL (3 warnings)' : 'in_progress',
          passed: next.length >= 3 ? false : null,
        })
        .eq('id', sess.attemptId)
    }

    if (next.length >= 3) {
      finishExam(true)
    }
  }, [finishExam])

  // Stage / module countdown timer (auto-advances to next module / break, never goes back!)
  useEffect(() => {
    if (stage !== 'exam' || !session?.stages?.length) return
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          const nextIdx = stageIdxRef.current + 1
          if (nextIdx < session.stages.length) {
            setStageIdx(nextIdx)
            setCurIdx(0)
            return session.stages[nextIdx].durationSec
          }
          clearInterval(t)
          finishExam(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [stage, session, finishExam])

  // Dynamic watermark moves every 10s
  useEffect(() => {
    if (stage !== 'exam') return
    const t = setInterval(() => setWmTick((v) => v + 1), 10000)
    return () => clearInterval(t)
  }, [stage])

  // Attach streams on exam/check
  useEffect(() => {
    if (stage === 'check' && checkVideoRef.current && camStreamRef.current) {
      checkVideoRef.current.srcObject = camStreamRef.current
      checkVideoRef.current.play().catch(() => {})
    }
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
  }, [stage, camOk])

  // Live mic sampling + >30s 0% alert
  useEffect(() => {
    if ((stage !== 'check' && stage !== 'exam') || !micAnalyserRef.current) return
    const analyser = micAnalyserRef.current
    const data = new Uint8Array(analyser.fftSize)
    const t = setInterval(() => {
      analyser.getByteTimeDomainData(data)
      let sum = 0
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128
        sum += v * v
      }
      const pct = Math.min(100, Math.round(Math.sqrt(sum / data.length) * 280))
      micLevelRef.current = pct
      setMicLevel(pct)
      if (pct > 3) {
        setMicTested(true)
        micSilentSecRef.current = 0
      } else if (stageRef.current === 'exam') {
        micSilentSecRef.current += 0.5
        if (micSilentSecRef.current === 30) {
          micSilentAlertsRef.current += 1
        }
      }
    }, 500)
    return () => clearInterval(t)
  }, [stage, micOk])

  // 5s Heartbeat to attempts.last_seen + mic_level + answers + Tauri Whitelist enforcement
  useEffect(() => {
    if (stage !== 'exam') return
    const hb = async () => {
      const sess = sessionRef.current
      if (isTauriApp()) {
        const killed = await tauriInvoke('enforce_whitelist_apps')
        if (Array.isArray(killed) && killed.length > 0) {
          const names = killed.join(', ')
          setExtAppAlert(`External app closed: ${names}`)
          setTimeout(() => setExtAppAlert(''), 5000)
          triggerWarning(`External app closed: ${names}`, { processName: names })
        }
      }
      if (!supabase || !sess?.attemptId) return
      await supabase
        .from('attempts')
        .update({
          last_seen: new Date().toISOString(),
          mic_level: micOk ? micLevelRef.current : 0,
          answers: {
            responses: answersRef.current,
            meta: {
              level: sess.level,
              teacher: sess.teacher,
              examDate: sess.date,
              blurLogs: blurLogsRef.current,
              micSilentAlerts: micSilentAlertsRef.current,
              ...selfieMetaRef.current,
            },
          },
          device_fingerprint: `${isMobileDevice() ? 'Mobile' : 'Desktop'} | ${camOk ? 'CAM ON' : 'NO CAM - NOT PENALIZED'} | ${micOk ? `MIC:${micLevelRef.current}%` : 'NO MIC'}`,
        })
        .eq('id', sess.attemptId)
    }
    hb()
    const t = setInterval(hb, 5000)
    return () => clearInterval(t)
  }, [stage, camOk, micOk, triggerWarning])

  // Listen for Proctor commands (Kick / Mute / Broadcast) & check attempt status
  useEffect(() => {
    if (stage !== 'exam' || !supabase || !session?.attemptId) return
    const ch = supabase
      .channel(`cmd:${session.attemptId}`)
      .on('broadcast', { event: 'proctor' }, ({ payload }) => {
        if (!payload) return
        if (payload.type === 'KICK') finishExam(true, 'KICKED')
        if (payload.type === 'BROADCAST' && payload.text) {
          setBroadcastBanner(payload.text)
          setTimeout(() => setBroadcastBanner(''), 10000)
        }
        if (payload.type === 'MUTE') {
          micStreamRef.current?.getAudioTracks().forEach((tr) => { tr.enabled = false })
        }
      })
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [stage, session?.attemptId, finishExam])

  // ONE random selfie during exam (NOT at start), with up to 3 face-detection retries
  useEffect(() => {
    if (stage !== 'exam' || !camStreamRef.current) return
    const delayMs = 18000 + Math.floor(Math.random() * 25000)
    let retryCount = 0
    let timer = null

    const attemptSelfie = async () => {
      if (stageRef.current !== 'exam' || finishedRef.current || !videoRef.current) return
      const res = await detectFaceInVideo(videoRef.current)
      const curStage = sessionRef.current?.stages?.[stageIdxRef.current]
      const curQ = curStage?.questions?.[curIdxRef.current]
      const wm = `${sessionRef.current?.name} | ${sessionRef.current?.code} | ${new Date().toLocaleTimeString()} | Q-${curQ?.id || 'X'}`
      if (res.detected) {
        const url = captureVideoDataUrl(videoRef.current, 320, 240, 0.72, wm)
        const livenessOk = !faceSignature || res.signature !== faceSignature
        selfieMetaRef.current = {
          selfieUrl: url,
          faceConfidence: res.confidence,
          livenessOk,
          selfieStatus: 'VERIFIED',
        }
      } else if (retryCount < 3) {
        retryCount += 1
        timer = setTimeout(attemptSelfie, 10000)
      } else {
        const url = captureVideoDataUrl(videoRef.current, 320, 240, 0.65, wm)
        selfieMetaRef.current = {
          selfieUrl: url,
          faceConfidence: 0,
          livenessOk: false,
          selfieStatus: 'NO FACE — CHECK PROCTOR',
        }
      }
    }

    timer = setTimeout(attemptSelfie, delayMs)
    return () => clearTimeout(timer)
  }, [stage, faceSignature])

  // Hardened Proctoring Listeners (Window blur alone = LOG ONLY, NOT a warning!)
  useEffect(() => {
    if (stage !== 'exam') return
    clearAllClipboards()
    const mobile = isMobileDevice()

    const onVis = () => {
      if (document.hidden) triggerWarning('TAB SWITCH / HIDDEN', { debounce: true })
    }
    const onBlur = () => {
      // Window blur alone = log only, NOT a warning
      blurLogsRef.current.push({ at: new Date().toLocaleTimeString() })
    }
    const onFocus = () => {
      clearAllClipboards()
    }
    const onBlock = (e) => { e.preventDefault() }
    const onFs = () => {
      if (document.fullscreenElement) {
        setFsBlockedOverlay(false)
      } else {
        if (!mobile) setFsBlockedOverlay(true)
        triggerWarning('FULLSCREEN EXIT', { debounce: true })
      }
    }
    const onKey = (e) => {
      const k = (e.key || '').toLowerCase()
      if (
        k === 'printscreen' ||
        k === 'f12' ||
        ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'p', 's', 'u'].includes(k)) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(k))
      ) {
        e.preventDefault()
        clearAllClipboards()
        triggerWarning(k === 'printscreen' ? 'PRINTSCREEN BLOCKED' : 'SHORTCUT / DEVTOOLS BLOCKED', { debounce: true })
      }
    }

    let unlistenPrint = () => {}
    tauriListen('printscreen-attempt', () => {
      clearAllClipboards()
      triggerWarning('PRINTSCREEN GLOBAL INTERCEPTED')
    }).then((fn) => { unlistenPrint = fn })

    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('blur', onBlur)
    window.addEventListener('focus', onFocus)
    document.addEventListener('contextmenu', onBlock)
    document.addEventListener('copy', onBlock)
    document.addEventListener('cut', onBlock)
    document.addEventListener('paste', onBlock)
    document.addEventListener('dragstart', onBlock)
    document.addEventListener('drop', onBlock)
    document.addEventListener('fullscreenchange', onFs)
    document.addEventListener('keydown', onKey)

    return () => {
      unlistenPrint()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('contextmenu', onBlock)
      document.removeEventListener('copy', onBlock)
      document.removeEventListener('cut', onBlock)
      document.removeEventListener('paste', onBlock)
      document.removeEventListener('dragstart', onBlock)
      document.removeEventListener('drop', onBlock)
      document.removeEventListener('fullscreenchange', onFs)
      document.removeEventListener('keydown', onKey)
    }
  }, [stage, triggerWarning])

  // Student WebRTC / LiveKit Publisher
  useEffect(() => {
    if (stage !== 'exam' || !session?.attemptId) return
    if (settings.livekitUrl && settings.livekitToken) {
      connectStudentLiveKit({
        url: settings.livekitUrl,
        token: settings.livekitToken,
        camStream: camStreamRef.current,
        micStream: micStreamRef.current,
        screenStream: screenStreamRef.current,
      }).then((room) => { livekitRoomRef.current = room }).catch(() => {})
    }

    if (!supabase) return
    const attemptId = session.attemptId
    const peers = new Map()
    const ch = supabase.channel(`rtc:${attemptId}`)
    ch.on('broadcast', { event: 'signal' }, async ({ payload }) => {
      if (!payload || payload.from === 'student' || !payload.viewerId) return
      const viewerId = payload.viewerId
      if (payload.type === 'WATCH_REQUEST') {
        if (peers.has(viewerId)) peers.get(viewerId).close()
        const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
        peers.set(viewerId, pc)
        const camTrack = camStreamRef.current?.getVideoTracks()[0]
        const micTrack = micStreamRef.current?.getAudioTracks()[0]
        const scrTrack = screenStreamRef.current?.getVideoTracks()[0]
        if (camTrack) pc.addTrack(camTrack, camStreamRef.current)
        if (micTrack) pc.addTrack(micTrack, micStreamRef.current)
        if (scrTrack) pc.addTrack(scrTrack, screenStreamRef.current)
        pc.onicecandidate = (ev) => {
          if (ev.candidate) ch.send({ type: 'broadcast', event: 'signal', payload: { from: 'student', viewerId, type: 'ICE', candidate: ev.candidate } })
        }
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        ch.send({ type: 'broadcast', event: 'signal', payload: { from: 'student', viewerId, type: 'OFFER', sdp: offer, camTrackId: camTrack?.id, scrTrackId: scrTrack?.id } })
      } else if (payload.type === 'ANSWER') {
        const pc = peers.get(viewerId)
        if (pc && payload.sdp) await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp)).catch(() => {})
      } else if (payload.type === 'ICE' && payload.candidate) {
        const pc = peers.get(viewerId)
        if (pc?.remoteDescription) await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {})
      }
    }).subscribe()

    return () => {
      peers.forEach((pc) => pc.close())
      supabase.removeChannel(ch)
    }
  }, [stage, session?.attemptId, settings.livekitUrl, settings.livekitToken])

  // Admin WebRTC / LiveKit Receiver
  useEffect(() => {
    if (view !== 'staff' || !selectedAttempt || selectedAttempt.status !== 'in_progress' || !supabase) {
      setRtcStatus('idle')
      return
    }
    if (settings.livekitUrl && settings.livekitToken) {
      connectAdminLiveKit({
        url: settings.livekitUrl,
        token: settings.livekitToken,
        onTrack: ({ track }) => {
          setRtcStatus('live')
          if (track.kind === 'video' && adminCamVideoRef.current) track.attach(adminCamVideoRef.current)
          if (track.kind === 'audio' && adminAudioRef.current) track.attach(adminAudioRef.current)
        },
      }).catch(() => {})
    }

    const viewerId = Math.random().toString(36).slice(2)
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
    let trackMeta = {}
    setRtcStatus('connecting')

    pc.ontrack = (ev) => {
      const stream = ev.streams[0] || new MediaStream([ev.track])
      if (ev.track.kind === 'audio' && adminAudioRef.current) {
        adminAudioRef.current.srcObject = stream
        adminAudioRef.current.play().catch(() => {})
      } else if (ev.track.kind === 'video') {
        if (trackMeta.scrTrackId && ev.track.id === trackMeta.scrTrackId && adminScreenVideoRef.current) {
          adminScreenVideoRef.current.srcObject = stream
          adminScreenVideoRef.current.play().catch(() => {})
        } else if (adminCamVideoRef.current) {
          adminCamVideoRef.current.srcObject = stream
          adminCamVideoRef.current.play().catch(() => {})
        }
      }
      setRtcStatus('live')
    }

    const ch = supabase.channel(`rtc:${selectedAttempt.id}`)
    pc.onicecandidate = (ev) => {
      if (ev.candidate) ch.send({ type: 'broadcast', event: 'signal', payload: { from: 'admin', viewerId, type: 'ICE', candidate: ev.candidate } })
    }
    ch.on('broadcast', { event: 'signal' }, async ({ payload }) => {
      if (!payload || payload.from !== 'student' || payload.viewerId !== viewerId) return
      if (payload.type === 'OFFER' && payload.sdp) {
        trackMeta = { camTrackId: payload.camTrackId, scrTrackId: payload.scrTrackId }
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
        const ans = await pc.createAnswer()
        await pc.setLocalDescription(ans)
        ch.send({ type: 'broadcast', event: 'signal', payload: { from: 'admin', viewerId, type: 'ANSWER', sdp: ans } })
      } else if (payload.type === 'ICE' && payload.candidate && pc.remoteDescription) {
        await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {})
      }
    }).subscribe((s) => {
      if (s === 'SUBSCRIBED') {
        ch.send({ type: 'broadcast', event: 'signal', payload: { from: 'admin', viewerId, type: 'WATCH_REQUEST' } })
      }
    })

    return () => {
      pc.close()
      supabase.removeChannel(ch)
    }
  }, [view, selectedAttempt, settings.livekitUrl, settings.livekitToken])

  // Step 1: Student enters ONLY Code
  async function validateCodeOnly() {
    setStErr('')
    const c = codeInput.trim().toUpperCase()
    if (!c) { setStErr('Kodni kiriting.'); return }
    if (!supabase) { setStErr(GENERIC_STUDENT_ERROR); return }

    setStBusy(true)
    try {
      const { data: row, error } = await supabase.from('exam_codes').select('*').eq('code', c).maybeSingle()
      if (error) { setStErr(GENERIC_STUDENT_ERROR); return }
      if (!row) { setStErr('Kod topilmadi.'); return }
      if (row.is_burned) { setStErr('Kod allaqachon ishlatilgan.'); return }

      // Read now, not at page load: the code may have been made after this page was opened.
      const { data: detail } = await supabase.from('profiles').select('full_name').eq('username', `CODE:${c}`).maybeSingle()
      if (!detail) { setStErr(GENERIC_STUDENT_ERROR); return }
      const meta = JSON.parse(detail.full_name)
      const today = new Date().toISOString().slice(0, 10)
      if (meta.date && meta.date !== today) {
        setStErr('Bugungi sana uchun emas.')
        return
      }

      const matchedExam = exams.find((e) => e.id === row.exam_id) || exams[0] || { id: row.exam_id, title: meta.examType || 'Midterm', level: meta.level || 'PRE-SAT' }
      const rosterList = Array.isArray(meta.roster) ? meta.roster : []
      setValidatedMeta({
        code: c,
        group: row.group_name || meta.group || 'TEST-1',
        studentName: meta.studentName || '',
        roster: rosterList,
        level: meta.level || matchedExam.level || 'PRE-SAT',
        examType: meta.examType || matchedExam.title,
        date: meta.date || today,
        teacher: meta.teacher || teacherGroups[row.group_name] || 'Jamal Teacher',
        exam: matchedExam,
      })
      setSelectedRosterName(meta.studentName || rosterList[0] || '')
      setStage('validated')
    } catch {
      setStErr(GENERIC_STUDENT_ERROR)
    } finally {
      setStBusy(false)
    }
  }

  async function burnCodeAndContinue() {
    if (!validatedMeta || !supabase) return
    const finalName = validatedMeta.studentName || selectedRosterName
    if (!finalName) { setStErr('Ro‘yxatdan ismingizni tanlang.'); return }

    setStBusy(true)
    setStErr('')
    try {
      const { data: burned, error: bErr } = await supabase
        .from('exam_codes')
        .update({ is_burned: true })
        .eq('code', validatedMeta.code)
        .eq('is_burned', false)
        .select()
        .maybeSingle()

      if (bErr || !burned) {
        setStErr(bErr ? GENERIC_STUDENT_ERROR : 'Kod allaqachon ishlatilgan.')
        return
      }

      const built = buildBluebookExam({
        exam: validatedMeta.exam,
        group: validatedMeta.group,
        customBank,
        breakMin: settings.breakMin || 10,
      })

      const { data: ins, error: aErr } = await supabase
        .from('attempts')
        .insert({
          code: validatedMeta.code,
          student_name: finalName,
          group_name: validatedMeta.group,
          exam_id: validatedMeta.exam.id,
          status: 'in_progress',
          last_seen: new Date().toISOString(),
          warnings: [],
          answers: { responses: {}, meta: { level: validatedMeta.level, teacher: validatedMeta.teacher, examDate: validatedMeta.date } },
        })
        .select()
        .single()

      if (aErr || !ins) { setStErr(GENERIC_STUDENT_ERROR); return }

      setSession({
        attemptId: ins.id,
        code: validatedMeta.code,
        name: finalName,
        group: validatedMeta.group,
        level: validatedMeta.level,
        teacher: validatedMeta.teacher,
        date: validatedMeta.date,
        exam: validatedMeta.exam,
        ...built,
      })
      setStageIdx(0)
      setCurIdx(0)
      setAnswers({})
      setFlagged({})
      setWarnings([])
      blurLogsRef.current = []
      selfieMetaRef.current = {}
      finishedRef.current = false
      setTimeLeft(built.stages[0].durationSec)
      setStage('check')
    } finally {
      setStBusy(false)
    }
  }

  async function requestOptionalCamMic() {
    setCheckErr('')
    try {
      const s = await requestOptimalCamAndMic()
      const vt = s.getVideoTracks()
      const at = s.getAudioTracks()
      if (vt.length) {
        camStreamRef.current = new MediaStream(vt)
        setCamOk(true)
        setTimeout(async () => {
          if (checkVideoRef.current) {
            const res = await detectFaceInVideo(checkVideoRef.current)
            if (res.signature) setFaceSignature(res.signature)
          }
        }, 1200)
      }
      if (at.length) {
        micStreamRef.current = new MediaStream(at)
        setMicOk(true)
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        if (AudioCtx) {
          const ctx = new AudioCtx()
          const src = ctx.createMediaStreamSource(micStreamRef.current)
          const analyser = ctx.createAnalyser()
          analyser.fftSize = 256
          src.connect(analyser)
          micAnalyserRef.current = analyser
        }
      }
    } catch {
      // Camera/Mic optional: NO CAM = NOT PENALIZED
      setCheckErr('Kamera/mikrofon topilmadi — NOT PENALIZED, davom etishingiz mumkin.')
    }
  }

  async function requestOptionalScreen() {
    setCheckErr('')
    if (isMobileDevice() || !navigator.mediaDevices?.getDisplayMedia) { setScreenOk(true); return }
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'monitor' }, audio: false })
      screenStreamRef.current = s
      setScreenOk(true)
    } catch {
      setCheckErr('Ekran ulashish ixtiyoriy — davom etishingiz mumkin.')
    }
  }

  async function handleStartClick() {
    if (isTauriApp()) {
      const nonWl = await tauriInvoke('list_non_whitelisted_apps')
      if (Array.isArray(nonWl) && nonWl.length > 0) {
        setWhitelistPendingApps(nonWl)
        setWhitelistConfirmModal(true)
        return
      }
    }
    beginExamNow()
  }

  async function beginExamNow() {
    if (isTauriApp()) {
      await tauriInvoke('enforce_whitelist_apps')
    }
    await clearAllClipboards()
    setWhitelistConfirmModal(false)
    document.documentElement.requestFullscreen?.().catch(() => {})
    setStage('exam')
  }

  // Staff Handlers
  async function handleStaffLogin(e) {
    e.preventDefault()
    setLoginErr('')
    const { data, error } = supabase
      ? await supabase.auth.signInWithPassword({ email: loginUser.trim(), password: loginPass })
      : { error: true }
    const { role, full_name } = data?.user?.app_metadata || {}
    if (error || !STAFF_ROLES.includes(role)) {
      if (!error) await supabase.auth.signOut()
      setLoginErr('Login yoki parol noto‘g‘ri.')
      return
    }
    setLoginPass('')
    await loadAll(true) // the saved log must be here before the first staff action adds to it
    setStaffUser({ role, full_name: full_name || data.user.email })
    setView('staff')
  }

  async function handleGenerateCodes({ date, level, examType, group, teacher, names, count, mode }) {
    if (!supabase) return []
    const matchedExam = exams.find((ex) => ex.level?.toUpperCase() === level.toUpperCase()) || exams[0]
    const examId = matchedExam?.id || 'pre-sat-mid'
    const n = Math.max(1, Math.min(200, Number(count) || 1))
    const codes = new Set()
    while (codes.size < n) codes.add(genRandomCode())
    const created = [...codes].map((code, i) => ({
      code,
      studentName: mode === 'individual' ? (names[i] || `Student ${i + 1}`) : '',
    }))
    const roster = mode === 'group' ? names : []

    // Details first: a code only starts working once everything about it is saved.
    const { error: metaErr } = await supabase.from('profiles').insert(
      created.map(({ code, studentName }) => ({
        username: `CODE:${code}`,
        role: 'code_meta',
        full_name: JSON.stringify({ date, level, examType, group, teacher, mode, studentName, roster }),
      }))
    )
    const { error } = metaErr ? { error: metaErr } : await supabase.from('exam_codes').insert(
      created.map(({ code }) => ({ code, exam_id: examId, group_name: group, is_burned: false }))
    )
    if (error) { window.alert('Codes were not saved. Please try again.'); return [] }
    await pushAudit('Generate Codes', `${n} codes for ${group} (${level} ${examType}, ${date})`)
    await loadAll()
    return created
  }

  function exportResultsCsv(rows) {
    const safe = (v) => {
      const s = String(v ?? '')
      const neutralized = /^[=+\-@]/.test(s) ? `'${s}` : s
      return `"${neutralized.replace(/"/g, '""')}"`
    }
    const header = ['Group', 'Name', 'Code', 'English %', 'Math %', 'Total %', 'Status', 'Warnings']
    const lines = [header.join(',')]
    rows.forEach((a) => {
      const m = a.answers?.meta || {}
      const ev = evaluateJamalsResult({ readingPct: m.readingPct ?? a.english_pct, writingPct: m.writingPct ?? a.english_pct, mathPct: a.math_pct, status: a.status, override: m.override })
      lines.push([a.group_name, a.student_name, a.code, ev.englishPct.toFixed(1), ev.mathPct.toFixed(1), ev.totalPct.toFixed(1), ev.label, (a.warnings || []).length].map(safe).join(','))
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `jamals-results-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const ss = String(timeLeft % 60).padStart(2, '0')
  const curExamStage = session?.stages?.[stageIdx]
  const curQuestion = curExamStage?.questions?.[curIdx]

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button onClick={() => { if (stage !== 'exam') { setView('student'); setStage('landing'); setSession(null) } }} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
            <Logo />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {view === 'student' && stage === 'landing' && (
              <button className="btn btn-ghost btn-sm" onClick={() => setView('staff-login')}>
                Staff Login
              </button>
            )}
            {view === 'staff-login' && (
              <button className="btn btn-ghost btn-sm" onClick={() => setView('student')}>
                Student View
              </button>
            )}
          </div>
        </div>
      </header>

      {/* STAFF LOGIN */}
      {view === 'staff-login' && (
        <main className="container-narrow">
          <div className="card">
            <h1 className="serif" style={{ margin: '0 0 6px', fontSize: 28 }}>Staff Login</h1>
            <p className="mut" style={{ margin: '0 0 16px' }}>Admin / Proctor / Support / Teacher</p>
            <form onSubmit={handleStaffLogin} style={{ display: 'grid', gap: 10 }}>
              <input type="email" autoComplete="username" placeholder="Email" value={loginUser} onChange={(e) => setLoginUser(e.target.value)} />
              <input type="password" placeholder="Password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} />
              {loginErr && <div className="alert alert-error">{loginErr}</div>}
              <button className="btn btn-full" type="submit">Kirish</button>
            </form>
          </div>
        </main>
      )}

      {/* STAFF PANEL */}
      {view === 'staff' && staffUser && (
        <StaffPanel
          staffUser={staffUser}
          onLogout={() => { supabase.auth.signOut(); setStaffUser(null); setView('student') }}
          attempts={attempts}
          codes={codes}
          exams={exams}
          accommodations={accommodations}
          roster={[]}
          teachers={TEACHERS}
          teacherGroups={teacherGroups}
          customBank={customBank}
          auditLogs={auditLogs}
          settings={settings}
          selectedAttempt={selectedAttempt}
          setSelectedAttempt={setSelectedAttempt}
          rtcStatus={rtcStatus}
          rtcMuted={rtcMuted}
          setRtcMuted={setRtcMuted}
          adminCamVideoRef={adminCamVideoRef}
          adminScreenVideoRef={adminScreenVideoRef}
          adminAudioRef={adminAudioRef}
          onGenerateCodes={handleGenerateCodes}
          onSaveAttemptMeta={async (id, meta) => {
            const a = attempts.find((x) => x.id === id)
            const resp = a?.answers?.responses || a?.answers || {}
            await supabase.from('attempts').update({ answers: { responses: resp, meta } }).eq('id', id)
            await loadAll()
          }}
          onWarnAttempt={async (a, reason) => {
            const next = [...(a.warnings || []), { reason, at: new Date().toLocaleTimeString(), questionId: 'PROCTOR' }]
            await supabase.from('attempts').update({ warnings: next, status: next.length >= 3 ? 'AUTO-SUBMIT FAIL (3 warnings)' : a.status, passed: next.length >= 3 ? false : a.passed }).eq('id', a.id)
            await pushAudit('Warn Student', `${a.student_name}: ${reason}`)
            await loadAll()
          }}
          onKickAttempt={async (a) => {
            await supabase.channel(`cmd:${a.id}`).send({ type: 'broadcast', event: 'proctor', payload: { type: 'KICK' } })
            await supabase.from('attempts').update({ status: 'KICKED', passed: false, submitted_at: new Date().toISOString() }).eq('id', a.id)
            await pushAudit('Kick Student', `${a.student_name} (${a.code})`)
            await loadAll()
          }}
          onMuteOne={async (a) => {
            await supabase.channel(`cmd:${a.id}`).send({ type: 'broadcast', event: 'proctor', payload: { type: 'MUTE' } })
            await pushAudit('Mute One', a.student_name)
          }}
          onMuteAll={async () => {
            for (const a of attempts.filter((x) => x.status === 'in_progress')) {
              await supabase.channel(`cmd:${a.id}`).send({ type: 'broadcast', event: 'proctor', payload: { type: 'MUTE' } })
            }
            await pushAudit('Mute All', 'All live students muted')
          }}
          onTalkToOne={async (a) => {
            await pushAudit('Talk to One', `Started audio channel with ${a.student_name}`)
          }}
          onBroadcastMessage={async (text) => {
            for (const a of attempts.filter((x) => x.status === 'in_progress')) {
              await supabase.channel(`cmd:${a.id}`).send({ type: 'broadcast', event: 'proctor', payload: { type: 'BROADCAST', text } })
            }
            await pushAudit('Broadcast', text)
          }}
          onBanStudent={async (a, reason) => {
            const meta = { ...(a.answers?.meta || {}), banReason: reason, bannedBy: staffUser.full_name }
            const resp = a.answers?.responses || a.answers || {}
            await supabase.from('attempts').update({ status: 'BANNED', passed: false, answers: { responses: resp, meta } }).eq('id', a.id)
            await pushAudit('Ban Student', `${a.student_name} (${a.code}): ${reason}`)
            await loadAll()
          }}
          onUnbanStudent={async (a) => {
            await supabase.from('attempts').update({ status: 'SUBMITTED' }).eq('id', a.id)
            await pushAudit('Unban Student', `${a.student_name}`)
            await loadAll()
          }}
          onOverrideResult={async (a, decision, reason) => {
            const meta = { ...(a.answers?.meta || {}), override: { decision, reason, by: staffUser.full_name, at: new Date().toISOString() } }
            const resp = a.answers?.responses || a.answers || {}
            await supabase.from('attempts').update({ passed: decision === 'PASS', answers: { responses: resp, meta } }).eq('id', a.id)
            await pushAudit(`Override to ${decision}`, `${a.student_name}: ${reason}`)
            await loadAll()
          }}
          onManualRegrade={async (a, eng, math, reason) => {
            const ev = evaluateJamalsResult({ readingPct: eng, writingPct: eng, mathPct: math, status: a.status })
            const meta = { ...(a.answers?.meta || {}), readingPct: eng, writingPct: eng, totalPct: ev.totalPct, regradeReason: reason, regradedBy: staffUser.full_name }
            const resp = a.answers?.responses || a.answers || {}
            await supabase.from('attempts').update({ english_pct: eng, math_pct: math, passed: ev.passed, answers: { responses: resp, meta } }).eq('id', a.id)
            await pushAudit('Manual Regrade', `${a.student_name} -> ENG ${eng}%, MATH ${math}% (${reason})`)
            await loadAll()
          }}
          onAddQuestion={async (q) => {
            const next = [...customBank, q]
            setCustomBank(next)
            await saveSysConfig('SYS:BANK', next)
            await pushAudit('Add Question', `${q.id} (${q.sec} ${q.level})`)
          }}
          onAssignTeacherGroup={async (group, teacherName) => {
            const next = { ...teacherGroups, [group]: teacherName }
            setTeacherGroups(next)
            await saveSysConfig('SYS:TEACHER_GROUPS', next)
            await pushAudit('Assign Teacher', `${group} -> ${teacherName}`)
          }}
          onAddAccommodation={async ({ student_name, reason }) => {
            await supabase.from('accommodations').insert({ student_name, reason, status: 'approved', decided_by: staffUser.full_name, decided_at: new Date().toISOString() })
            await pushAudit('Set Accommodation', `${student_name}: ${reason}`)
            await loadAll()
          }}
          onDeleteAccommodation={async (id) => {
            await supabase.from('accommodations').delete().eq('id', id)
            await loadAll()
          }}
          onDeleteAttempt={async (id) => {
            await supabase.from('attempts').delete().eq('id', id)
            await pushAudit('Delete Attempt', id)
            await loadAll()
          }}
          onDeleteCode={async (code) => {
            await supabase.from('exam_codes').delete().eq('code', code)
            await pushAudit('Delete Code', code)
            await loadAll()
          }}
          onCleanupByPolicy={async ({ beforeDate }) => {
            if (!beforeDate) return
            for (const a of attempts) {
              if ((a.started_at || '').slice(0, 10) < beforeDate && a.answers?.meta?.selfieUrl) {
                const meta = { ...a.answers.meta, selfieUrl: null }
                await supabase.from('attempts').update({ answers: { responses: a.answers.responses || {}, meta } }).eq('id', a.id)
              }
            }
            await pushAudit('Cleanup Selfies', `Before ${beforeDate}`)
            await loadAll()
          }}
          onUpdateSettings={async (next) => {
            setSettings(next)
            await saveSysConfig('SYS:SETTINGS', next)
            await pushAudit('Update Settings', `Break ${next.breakMin}m, Cleanup ${next.cleanupDays}d`)
          }}
          onSaveStaffPassword={async (password) => {
            const { error } = await supabase.auth.updateUser({ password })
            if (error) { window.alert('Password was not changed: ' + error.message); return }
            window.alert('Password changed.')
            await pushAudit('Change Password', staffUser.full_name)
          }}
          onExportCsv={exportResultsCsv}
        />
      )}

      {/* STUDENT VIEW */}
      {view === 'student' && (
        <>
          {/* 1. CODE-ONLY LANDING */}
          {stage === 'landing' && (
            <main className="container-narrow">
              <div className="card">
                <h1 className="serif" style={{ fontSize: 30, margin: '0 0 6px' }}>Jamals International Academy</h1>
                <p className="mut" style={{ margin: '0 0 18px' }}>Bir martalik imtihon kodini kiriting.</p>
                <label className="kpi-label">Imtihon kodi</label>
                <input
                  className="mono"
                  placeholder="Masalan: JAMALS-7K2P9"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && validateCodeOnly()}
                />
                {stErr && <div className="alert alert-error" style={{ marginTop: 12 }}>{stErr}</div>}
                <button className="btn btn-full" style={{ marginTop: 16 }} disabled={stBusy} onClick={validateCodeOnly}>
                  {stBusy ? 'Tekshirilmoqda...' : 'Kodni tekshirish →'}
                </button>
              </div>
            </main>
          )}

          {/* 2. VALIDATED — CONFIRM IDENTITY + BLUEBOOK BREAKDOWN */}
          {stage === 'validated' && validatedMeta && (
            <main className="container-mid">
              <div className="card">
                <h1 className="serif" style={{ margin: '0 0 10px', fontSize: 28 }}>Ma’lumotlarni tasdiqlang</h1>
                {validatedMeta.studentName ? (
                  <p style={{ fontSize: 16 }}>
                    Siz: <b>{validatedMeta.studentName}</b> · Guruh: <b>{validatedMeta.group}</b> · Imtihon: <b>{validatedMeta.examType}</b> · Sana: <b>{validatedMeta.date}</b> · O‘qituvchi: <b>{validatedMeta.teacher}</b>
                  </p>
                ) : (
                  <div>
                    <p>Guruh: <b>{validatedMeta.group}</b> · Imtihon: <b>{validatedMeta.examType}</b> · Sana: <b>{validatedMeta.date}</b></p>
                    <label className="kpi-label">Ro‘yxatdan ismingizni tanlang</label>
                    <select value={selectedRosterName} onChange={(e) => setSelectedRosterName(e.target.value)}>
                      {validatedMeta.roster.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                )}

                {(() => {
                  const preview = buildBluebookExam({ exam: validatedMeta.exam, group: validatedMeta.group, breakMin: settings.breakMin || 10 })
                  const bp = preview.blueprint
                  return (
                    <div className="subcard" style={{ marginTop: 14 }}>
                      <b>Imtihon tuzilishi (Bluebook):</b>
                      <div className="mut" style={{ marginTop: 6, fontSize: 14, display: 'grid', gap: 4 }}>
                        <div>• Section 1 (English): {bp.engMod1Count + bp.engMod2Count} savol · {bp.engMod1Min + bp.engMod2Min} daqiqa · {bp.isModular ? '2 modul' : '1 modul'}</div>
                        <div>• Tanaffus (Break): {bp.breakMin} daqiqa (English tugagach orqaga qaytib bo‘lmaydi)</div>
                        <div>• Section 2 (Math): {bp.mathMod1Count + bp.mathMod2Count} savol · {bp.mathMod1Min + bp.mathMod2Min} daqiqa · {bp.isModular ? '2 modul' : '1 modul'}</div>
                        <div>• Jami: <b>{bp.totalQuestions} savol · {bp.totalMin} daqiqa</b></div>
                      </div>
                    </div>
                  )
                })()}

                {stErr && <div className="alert alert-error" style={{ marginTop: 12 }}>{stErr}</div>}
                <button className="btn btn-full" style={{ marginTop: 16 }} disabled={stBusy} onClick={burnCodeAndContinue}>
                  {stBusy ? 'Tayyorlanmoqda...' : 'Boshlash →'}
                </button>
              </div>
            </main>
          )}

          {/* 3. OPTIONAL DEVICE & MIC TEST (NO CAM = NOT PENALIZED) */}
          {stage === 'check' && session && (
            <main className="container-mid">
              <div className="card">
                <h1 className="serif" style={{ margin: '0 0 6px', fontSize: 28 }}>Qurilma tekshiruvi (Ixtiyoriy)</h1>
                <p className="mut" style={{ margin: '0 0 14px' }}>Kamera yoki mikrofon bo‘lmasa ham imtihonga ruxsat beriladi (NO CAM = NOT PENALIZED).</p>
                <div style={{ display: 'grid', gap: 10 }}>
                  <div className="subcard" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Kamera va Mikrofon</span>
                    <span className={`chip ${camOk ? 'chip-green' : 'chip-amber'}`}>{camOk ? 'CAM ON' : 'NO CAM — NOT PENALIZED'}</span>
                  </div>
                  {camOk && (
                    <div className="subcard" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                      <video ref={checkVideoRef} autoPlay muted playsInline style={{ width: 160, height: 120, borderRadius: 8, objectFit: 'cover' }} />
                      <div style={{ flex: 1 }}>
                        <b>Mic Test: Biror narsa ayting</b>
                        <div style={{ height: 10, background: '#0F1815', borderRadius: 6, marginTop: 8, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${micLevel}%`, background: 'var(--green)', transition: 'width 0.1s' }} />
                        </div>
                        <div className="mut" style={{ fontSize: 12, marginTop: 6 }}>
                          {micOk ? (micTested ? 'Mikrofon ishlayapti ✓' : `Ovoz darajasi: ${micLevel}%`) : 'Mic not detected — NOT PENALIZED'}
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="subcard" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Ekran ulashish (ixtiyoriy)</span>
                    <span className={`chip ${screenOk ? 'chip-green' : 'chip-amber'}`}>{screenOk ? 'SCREEN ON' : 'IXTIYORIY'}</span>
                  </div>
                </div>
                {checkErr && <div className="alert alert-error" style={{ marginTop: 12 }}>{checkErr}</div>}
                <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                  <button className="btn btn-ghost" onClick={requestOptionalCamMic}>Kamera + Mikrofonni yoqish</button>
                  {!isMobileDevice() && <button className="btn btn-ghost" onClick={requestOptionalScreen}>Butun ekranni ulashish</button>}
                </div>
                <button className="btn btn-full" style={{ marginTop: 16 }} onClick={() => setStage('rules')}>Qoidalarga o‘tish →</button>
              </div>
            </main>
          )}

          {/* 4. RULES + WHITELIST CHECK */}
          {stage === 'rules' && session && (
            <main className="container-mid">
              <div className="card">
                <h1 className="serif" style={{ margin: 0, fontSize: 28 }}>Imtihon Qoidalari</h1>
                <ul className="mut" style={{ marginTop: 14, paddingLeft: 20, display: 'grid', gap: 8 }}>
                  <li>3 ta tasdiqlangan ogohlantirish = avtomatik topshirish (FAIL).</li>
                  <li>Imtihon vaqtida faqat Jamals Exam oynasi ochiq bo‘lishi kerak (boshqa dasturlar yopiladi).</li>
                  <li>Nusxalash, PrintScreen va DevTools bloklangan.</li>
                  <li>English bo‘limi va 10 daqiqalik tanaffusdan so‘ng orqaga qaytib bo‘lmaydi.</li>
                </ul>
                <button className="btn btn-full" style={{ marginTop: 18 }} onClick={handleStartClick}>
                  Qabul qilaman — Imtihonni boshlash
                </button>
              </div>
            </main>
          )}

          {/* Whitelist App Kill Confirmation Modal */}
          {whitelistConfirmModal && (
            <div className="modal-backdrop">
              <div className="card" style={{ maxWidth: 460, width: '100%' }}>
                <h3 style={{ marginTop: 0 }}>Closing all other apps for exam</h3>
                <p className="mut">Closing all other apps for exam. Unsaved work will be lost. Continue?</p>
                <div className="subcard mono" style={{ fontSize: 12, maxHeight: 120, overflowY: 'auto' }}>
                  {whitelistPendingApps.join(', ')}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                  <button className="btn btn-full" onClick={beginExamNow}>Continue</button>
                </div>
              </div>
            </div>
          )}

          {/* 5. EXAM */}
          {stage === 'exam' && session && curExamStage && (
            <main className="container exam-noselect">
              <video ref={videoRef} muted playsInline style={{ position: 'fixed', bottom: 0, right: 0, width: 2, height: 2, opacity: 0.01, pointerEvents: 'none' }} />
              <video ref={screenVideoRef} muted playsInline style={{ position: 'fixed', bottom: 0, right: 0, width: 2, height: 2, opacity: 0.01, pointerEvents: 'none' }} />

              {broadcastBanner && (
                <div className="alert" style={{ background: 'rgba(60,184,92,0.18)', border: '1px solid var(--green)', marginBottom: 10 }}>
                  <b>Proktor xabari:</b> {broadcastBanner}
                </div>
              )}
              {extAppAlert && (
                <div className="alert alert-error" style={{ marginBottom: 10 }}>{extAppAlert}</div>
              )}

              {flashReason && (
                <div className="warn-overlay">
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 38, fontWeight: 800 }}>OGOHLANTIRISH {warnings.length}/3</div>
                    <div className="mono" style={{ fontSize: 16, marginTop: 8 }}>{flashReason}</div>
                  </div>
                </div>
              )}

              {fsBlockedOverlay && !flashReason && (
                <div className="modal-backdrop" style={{ zIndex: 58, backdropFilter: 'blur(8px)' }}>
                  <div className="card" style={{ maxWidth: 420, width: '100%', textAlign: 'center' }}>
                    <h2 style={{ color: '#FF9497', marginTop: 0 }}>To‘liq ekrandan chiqdingiz!</h2>
                    <button className="btn btn-full" onClick={() => document.documentElement.requestFullscreen?.().then(() => setFsBlockedOverlay(false)).catch(() => {})}>
                      Fullscreen ga qaytish
                    </button>
                  </div>
                </div>
              )}

              <div className="card" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: timeLeft < 120 ? '#FF9497' : '#fff' }}>⏱ {mm}:{ss}</div>
                <div style={{ fontWeight: 700 }}>{curExamStage.title} · {session.name}</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className={`chip ${camOk ? 'chip-green' : 'chip-amber'}`}>{camOk ? 'CAM ON' : 'NO CAM'}</span>
                  <span className={`chip ${micOk ? 'chip-green' : 'chip-amber'}`}>{micOk ? `MIC ${micLevel}%` : 'NO MIC'}</span>
                  <span className={`chip ${warnings.length ? 'chip-red' : 'chip-green'}`}>Ogohlantirish: {warnings.length}/3</span>
                </div>
              </div>

              {curExamStage.isBreak ? (
                <div className="card" style={{ marginTop: 18, textAlign: 'center' }}>
                  <h1 className="serif">Tanaffus / Break</h1>
                  <p className="mut">English bo‘limi yakunlandi. Endi Math bo‘limiga tayyorlaning. Orqaga qaytish mumkin emas.</p>
                  <div className="mono" style={{ fontSize: 42, fontWeight: 800, margin: '18px 0' }}>{mm}:{ss}</div>
                  <button
                    className="btn"
                    onClick={() => {
                      const nextIdx = stageIdx + 1
                      setStageIdx(nextIdx)
                      setCurIdx(0)
                      setTimeLeft(session.stages[nextIdx].durationSec)
                    }}
                  >
                    Math bo‘limini boshlash →
                  </button>
                </div>
              ) : curQuestion && (
                <div className="grid-exam">
                  <section className="card" style={{ position: 'relative', overflow: 'hidden' }}>
                    {/* Tiled dynamic watermark moving every 10s */}
                    <div className="watermark-grid" style={{ transform: `translate(${(wmTick % 3) * 14}px, ${(wmTick % 2) * 18}px)` }}>
                      {Array.from({ length: 6 }).map((_, wi) => (
                        <span key={wi} className="mono">
                          {session.name} | {session.code} | {new Date().toLocaleTimeString()} | Q-{curQuestion.id}
                        </span>
                      ))}
                    </div>

                    <div style={{ position: 'relative', zIndex: 2 }}>
                      <div className="chip chip-green">{curQuestion.sec} · {curQuestion.topic}</div>
                      {curQuestion.passage && (
                        <div className="subcard" style={{ borderLeft: '4px solid var(--green)', marginTop: 12, lineHeight: 1.6 }}>
                          {curQuestion.passage}
                        </div>
                      )}
                      <h2 style={{ fontSize: 20, margin: '14px 0 16px' }}>{curQuestion.q}</h2>
                      <div style={{ display: 'grid', gap: 10 }}>
                        {curQuestion.shuffledOpts.map((optText, i) => {
                          const key = `${curExamStage.key}:${curIdx}`
                          return (
                            <button
                              key={i}
                              disabled={locked || fsBlockedOverlay}
                              onClick={() => setAnswers((p) => ({ ...p, [key]: i }))}
                              className={`opt-btn ${answers[key] === i ? 'selected' : ''}`}
                            >
                              <span className="mono" style={{ color: 'var(--green)', fontWeight: 800 }}>{'ABCD'[i]}.</span>
                              <span>{optText}</span>
                            </button>
                          )
                        })}
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
                        <button className="btn btn-ghost" disabled={curIdx === 0} onClick={() => setCurIdx((v) => v - 1)}>← Oldingi</button>
                        <button className="btn" disabled={curIdx === curExamStage.questions.length - 1} onClick={() => setCurIdx((v) => v + 1)}>Keyingi →</button>
                        <button className="btn btn-ghost" onClick={() => setFlagged((p) => ({ ...p, [`${curExamStage.key}:${curIdx}`]: !p[`${curExamStage.key}:${curIdx}`] }))}>
                          {flagged[`${curExamStage.key}:${curIdx}`] ? '★ Belgilangan' : '☆ Belgilash'}
                        </button>
                        {stageIdx < session.stages.length - 1 ? (
                          <button
                            className="btn"
                            style={{ marginLeft: 'auto' }}
                            onClick={() => {
                              const nextIdx = stageIdx + 1
                              setStageIdx(nextIdx)
                              setCurIdx(0)
                              setTimeLeft(session.stages[nextIdx].durationSec)
                            }}
                          >
                            Keyingi bo‘lim →
                          </button>
                        ) : (
                          <button className="btn btn-red" style={{ marginLeft: 'auto' }} onClick={() => setConfirmSubmit(true)}>
                            Topshirish / Submit
                          </button>
                        )}
                      </div>
                    </div>
                  </section>

                  <aside className="card" style={{ alignSelf: 'start' }}>
                    <div className="kpi-label">Savollar ({curExamStage.questions.length})</div>
                    <div className="q-nav-grid">
                      {curExamStage.questions.map((_, i) => {
                        const k = `${curExamStage.key}:${i}`
                        return (
                          <button
                            key={i}
                            onClick={() => setCurIdx(i)}
                            className={`q-dot ${i === curIdx ? 'current' : ''} ${answers[k] !== undefined ? 'answered' : flagged[k] ? 'flagged' : ''}`}
                          >
                            {i + 1}
                          </button>
                        )
                      })}
                    </div>
                  </aside>
                </div>
              )}

              {confirmSubmit && (
                <div className="modal-backdrop">
                  <div className="card" style={{ maxWidth: 400, width: '100%' }}>
                    <h3 style={{ marginTop: 0 }}>Imtihonni topshirasizmi?</h3>
                    <p className="mut">Topshirgandan so‘ng javoblarni o‘zgartirib bo‘lmaydi.</p>
                    <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                      <button className="btn btn-red" style={{ flex: 1 }} onClick={() => { setConfirmSubmit(false); finishExam(false) }}>Ha, topshirish</button>
                      <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConfirmSubmit(false)}>Qaytish</button>
                    </div>
                  </div>
                </div>
              )}
            </main>
          )}

          {/* 6. DONE */}
          {stage === 'done' && session && (
            <main className="container-narrow">
              <div className="card" style={{ textAlign: 'center' }}>
                <h1 className="serif" style={{ margin: '0 0 8px' }}>Imtihon topshirildi</h1>
                <div className="subcard" style={{ textAlign: 'left', marginTop: 14 }}>
                  <div><b>Ism:</b> {session.name}</div>
                  <div><b>Guruh:</b> {session.group}</div>
                  <div><b>Kod:</b> <span className="mono">{session.code}</span></div>
                  <div><b>Vaqt:</b> {submittedAt}</div>
                </div>
                <p className="mut" style={{ marginTop: 14 }}>Kodingiz kuydi. Natijani faqat o‘qituvchingiz e’lon qiladi.</p>
                <button className="btn btn-full" style={{ marginTop: 14 }} onClick={() => { setStage('landing'); setSession(null); setCodeInput('') }}>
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
