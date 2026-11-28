import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { createClient } from '@supabase/supabase-js'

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

// 10-question sample bank (Math + English Reading/Writing)
const BANK = [
  { id: 1, sec: 'Math', topic: 'Linear Equations', q: 'If 3x + 7 = 22, what is the value of x?', opts: ['3', '5', '7', '15'], a: 1 },
  { id: 2, sec: 'Math', topic: 'Percentages', q: 'What is 15% of 200?', opts: ['20', '25', '30', '35'], a: 2 },
  { id: 3, sec: 'Math', topic: 'Geometry', q: 'A rectangle has length 9 and width 4. What is its perimeter?', opts: ['13', '26', '36', '18'], a: 1 },
  { id: 4, sec: 'Math', topic: 'Algebra', q: 'If 2(x - 3) = 14, what is x?', opts: ['7', '8', '10', '11'], a: 2 },
  { id: 5, sec: 'Math', topic: 'Ratios', q: 'A car travels 180 km in 3 hours at constant speed. How far will it travel in 5 hours?', opts: ['240 km', '270 km', '300 km', '360 km'], a: 2 },
  { id: 6, sec: 'English', topic: 'Grammar', q: 'Choose the correct verb: "Neither the teacher nor the students ___ ready."', opts: ['is', 'are', 'was', 'be'], a: 1 },
  { id: 7, sec: 'English', topic: 'Vocabulary', q: 'Which word is closest in meaning to "ephemeral"?', opts: ['Permanent', 'Short-lived', 'Ancient', 'Complex'], a: 1 },
  { id: 8, sec: 'English', topic: 'Reading', passage: 'Urban streets lined with mature trees consistently record lower afternoon surface temperatures than treeless streets, reducing cooling energy demand in nearby buildings.', q: 'According to the passage, what is one effect of tree-lined urban streets?', opts: ['They increase traffic speed', 'They lower afternoon surface temperatures', 'They raise cooling energy demand', 'They eliminate street noise'], a: 1 },
  { id: 9, sec: 'English', topic: 'Transitions', q: '"The bus arrived twenty minutes late. ___, Mara missed the start of her first lecture."', opts: ['For example', 'Consequently', 'On the contrary', 'Meanwhile'], a: 1 },
  { id: 10, sec: 'English', topic: 'Grammar', q: 'Select the clearest sentence:', opts: ['She has wrote three essays today.', 'She has written three essays today.', 'She writing three essays today.', 'She have written three essays today.'], a: 1 },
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
  // Navigation & Auth
  const [view, setView] = useState('student') // 'student' | 'login' | 'admin'
  const [adminUser, setAdminUser] = useState(null)
  const [loginUser, setLoginUser] = useState('')
  const [loginPass, setLoginPass] = useState('')
  const [loginErr, setLoginErr] = useState('')

  // Connection & Shared Supabase Data
  const [dbStatus, setDbStatus] = useState({ ok: false, checking: true, error: '', activeCount: 0 })
  const [exams, setExams] = useState(FALLBACK_EXAMS)
  const [customGroups, setCustomGroups] = useState([])
  const [activeCodes, setActiveCodes] = useState([])
  const [attempts, setAttempts] = useState([])
  const [accommodations, setAccommodations] = useState([])
  const [banner, setBanner] = useState(null) // { type: 'ok' | 'err', text: string }

  // Student Entry State
  const [stGroup, setStGroup] = useState('TEST-1')
  const [stName, setStName] = useState('')
  const [stCode, setStCode] = useState('')
  const [wantAccom, setWantAccom] = useState(false)
  const [accomReason, setAccomReason] = useState('')
  const [stBusy, setStBusy] = useState(false)
  const [stErr, setStErr] = useState('')

  // Student Exam Flow State
  const [stage, setStage] = useState('landing') // 'landing' | 'validated' | 'check' | 'rules' | 'exam' | 'done'
  const [testMode, setTestMode] = useState(false)
  const [session, setSession] = useState(null) // { attemptId, code, name, group, exam, built, startedAt }
  const [curIdx, setCurIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [flagged, setFlagged] = useState({})
  const [warnings, setWarnings] = useState([])
  const [flashReason, setFlashReason] = useState('')
  const [locked, setLocked] = useState(false)
  const [timeLeft, setTimeLeft] = useState(20 * 60)
  const [camState, setCamState] = useState('Not checked')
  const [micState, setMicState] = useState('Not checked')
  const [fsOk, setFsOk] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [submittedAt, setSubmittedAt] = useState('')
  const [wmPos, setWmPos] = useState(0)

  // Admin Panel State
  const [adminTab, setAdminTab] = useState('codes') // 'codes' | 'cctv' | 'results' | 'accommodations' | 'test'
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

  // Refs for timers/listeners
  const answersRef = useRef({})
  const warningsRef = useRef([])
  const sessionRef = useRef(null)
  const finishedRef = useRef(false)
  const stageRef = useRef('landing')

  useEffect(() => { answersRef.current = answers }, [answers])
  useEffect(() => { warningsRef.current = warnings }, [warnings])
  useEffect(() => { sessionRef.current = session }, [session])
  useEffect(() => { stageRef.current = stage }, [stage])

  // Merged list of all groups
  const allGroups = useMemo(() => {
    const set = new Set([...DEFAULT_GROUPS, ...customGroups])
    activeCodes.forEach((c) => { if (c.group_name) set.add(c.group_name) })
    attempts.forEach((a) => { if (a.group_name) set.add(a.group_name) })
    return Array.from(set)
  }, [customGroups, activeCodes, attempts])

  // Load everything from Supabase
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
      setDbStatus({ ok: true, checking: false, error: '', activeCount: (codeRes.data || []).length })
    } catch (e) {
      setDbStatus({ ok: false, checking: false, error: e.message || String(e), activeCount: 0 })
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  // Auto-refresh CCTV / live data every 3 seconds when not actively taking an exam
  useEffect(() => {
    if (stage === 'exam') return
    const timer = setInterval(() => {
      loadAll()
    }, 3000)
    return () => clearInterval(timer)
  }, [stage, loadAll])
  // Build randomized exam questions + randomized options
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

  // Finish / Submit exam
  const finishExam = useCallback(async (autoFail = false) => {
    if (finishedRef.current || !sessionRef.current) return
    finishedRef.current = true
    const sess = sessionRef.current
    const ans = answersRef.current
    const warns = warningsRef.current

    let engOk = 0, engTot = 0, mathOk = 0, mathTot = 0
    sess.built.forEach((q, idx) => {
      const isRight = ans[idx] === q.correctIdx
      if (q.sec === 'Math') {
        mathTot++
        if (isRight) mathOk++
      } else {
        engTot++
        if (isRight) engOk++
      }
    })

    const engPct = engTot ? Math.round((engOk / engTot) * 100) : 0
    const mathPct = mathTot ? Math.round((mathOk / mathTot) * 100) : 0
    const overallPct = Math.round(((engOk + mathOk) / sess.built.length) * 100)
    const status = autoFail ? 'AUTO-SUBMIT FAIL (3 warnings)' : 'SUBMITTED'

    if (supabase && sess.attemptId && !sess.isTest) {
      await supabase
        .from('attempts')
        .update({
          status,
          submitted_at: new Date().toISOString(),
          answers: ans,
          warnings: warns,
          english_pct: engPct,
          math_pct: mathPct,
          passed: !autoFail && overallPct >= 60,
        })
        .eq('id', sess.attemptId)
    }

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    }
    setSubmittedAt(new Date().toLocaleString())
    setStage('done')
    loadAll()
  }, [loadAll])

  // Anti-cheat warning handler
  const triggerWarning = useCallback(async (reason) => {
    if (stageRef.current !== 'exam' || finishedRef.current) return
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
        })
        .eq('id', sess.attemptId)
    }

    if (next.length >= 3) {
      finishExam(true)
    }
  }, [finishExam])

  // Exam timer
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

  // Periodic auto-save every 10s during exam
  useEffect(() => {
    if (stage !== 'exam') return
    const t = setInterval(async () => {
      const sess = sessionRef.current
      if (supabase && sess?.attemptId && !sess.isTest) {
        await supabase
          .from('attempts')
          .update({ answers: answersRef.current, warnings: warningsRef.current })
          .eq('id', sess.attemptId)
      }
    }, 10000)
    return () => clearInterval(t)
  }, [stage])

  // Moving watermark every 25s
  useEffect(() => {
    if (stage !== 'exam') return
    const t = setInterval(() => setWmPos((p) => (p + 1) % 4), 25000)
    return () => clearInterval(t)
  }, [stage])

  // Proctoring listeners during exam
  useEffect(() => {
    if (stage !== 'exam') return
    const onVis = () => { if (document.hidden) triggerWarning('TAB SWITCH') }
    const onBlur = () => { triggerWarning('WINDOW BLUR') }
    const onCtx = (e) => { e.preventDefault(); triggerWarning('RIGHT-CLICK BLOCKED') }
    const onCopy = (e) => { e.preventDefault(); triggerWarning('COPY / PASTE BLOCKED') }
    const onFs = () => {
      if (document.fullscreenElement) setFsOk(true)
      else triggerWarning('FULLSCREEN EXIT')
    }
    const onKey = (e) => {
      const k = e.key.toLowerCase()
      if (k === 'printscreen' || ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'p', 's'].includes(k))) {
        e.preventDefault()
        triggerWarning('SHORTCUT / SCREENSHOT BLOCKED')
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

  // Keyboard navigation during exam (1-4, arrows)
  useEffect(() => {
    if (stage !== 'exam' || locked) return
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
  }, [stage, curIdx, locked])

  // Student Step 1: Validate code in Supabase (do NOT burn yet until they click Start)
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

      if (wantAccom) {
        const { error: accErr } = await supabase.from('accommodations').insert({
          student_name: nm,
          reason: accomReason.trim() || "Imtiyoz so'raldi",
          status: 'pending',
        })
        if (accErr) {
          setStErr(`Imtiyoz yuborishda xato: ${fmtErr(accErr)}`)
          return
        }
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
  // Student Step 2: Burn code + insert attempt in Supabase + proceed to device check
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

      const { error: burnErr } = await supabase
        .from('exam_codes')
        .update({ is_burned: true })
        .eq('code', session.code)
        .eq('is_burned', false)

      if (burnErr) {
        setStErr(`Kodni band qilishda xato: ${fmtErr(burnErr)}`)
        return
      }

      const deviceFp = `${/Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Phone' : 'Laptop'} · ${navigator.platform || 'Web'}`
      const { data: ins, error: attErr } = await supabase
        .from('attempts')
        .insert({
          code: session.code,
          student_name: session.name,
          group_name: session.group,
          exam_id: session.exam.id,
          device_fingerprint: deviceFp,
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
    } catch {
      setFsOk(false)
    }
    setStage('exam')
  }

  function resetToLanding() {
    setStage('landing')
    setSession(null)
    setTestMode(false)
    setStCode('')
    setStErr('')
    setAnswers({})
    setWarnings([])
    finishedRef.current = false
  }

  // Admin Actions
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

  function copyAttemptsCsv() {
    const header = ['Student', 'Group', 'Exam', 'Code', 'Status', 'English%', 'Math%', 'Warnings', 'Started']
    const rows = filteredAttempts.map((a) => [
      `"${(a.student_name || '').replace(/"/g, '""')}"`,
      `"${a.group_name || ''}"`,
      a.exam_id || '',
      a.code || '',
      a.status || '',
      a.english_pct ?? '',
      a.math_pct ?? '',
      Array.isArray(a.warnings) ? a.warnings.length : 0,
      a.started_at || '',
    ])
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
    navigator.clipboard?.writeText(csv).catch(() => {})
    setBanner({ type: 'ok', text: 'CSV buferga nusxalandi.' })
  }

  // Filtered Admin Data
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
  const submittedCount = attempts.filter((a) => a.status === 'SUBMITTED').length
  const failedCount = attempts.filter((a) => (a.status || '').includes('FAIL')).length
  const pendingAccCount = accommodations.filter((a) => a.status === 'pending').length

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const ss = String(timeLeft % 60).padStart(2, '0')
  return (
    <div className="app-shell">
      {/* Top Bar */}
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

      {/* Connection Error Debug Bar (visible if Supabase fails) */}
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

      {/* Global Toast Banner */}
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

      {/* ==================== STAFF LOGIN VIEW ==================== */}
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

      {/* ==================== ADMIN PANEL VIEW ==================== */}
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

          {/* KPI Bar */}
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
              <div className="kpi-label">Topshirilgan</div>
              <div className="kpi-val">{submittedCount}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label">3x Ogohlantirish (Fail)</div>
              <div className="kpi-val" style={{ color: failedCount ? 'var(--red)' : '#fff' }}>{failedCount}</div>
            </div>
          </div>

          {/* Admin Tabs */}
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

          {/* TAB 1: CODES & GROUPS */}
          {adminTab === 'codes' && (
            <div className="grid-admin">
              {/* Left: Exam Selector + Group Manager */}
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

              {/* Right: Real-Time Generator + Live Active Codes */}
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

                {/* Active Codes Filter & List */}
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

          {/* TAB 2: CCTV */}
          {adminTab === 'cctv' && (
            <section className="card" style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 20 }}>CCTV — Jonli Nazorat (har 3s yangilanadi)</h2>
                  <p className="mut" style={{ margin: '2px 0 0' }}>O‘quvchilarning real vaqtdagi holati va ogohlantirishlari.</p>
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
                    const isFail = (a.status || '').includes('FAIL')
                    const isDone = a.status === 'SUBMITTED'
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
                          <span className={`chip ${isFail ? 'chip-red' : isDone ? 'chip-green' : 'chip-amber'}`}>
                            {a.status}
                          </span>
                        </div>
                        <div className="mut" style={{ fontSize: 12, marginTop: 4 }}>
                          {a.group_name} · <span className="mono">{a.code}</span> · {a.exam_id}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 12 }}>
                          <span>Javoblar: <b>{ansLen}/10</b></span>
                          <span style={{ color: warnLen > 0 ? '#FF9497' : 'var(--muted)', fontWeight: 700 }}>
                            Ogohlantirish: {warnLen}/3
                          </span>
                        </div>
                        <div className="mut" style={{ fontSize: 11, marginTop: 6 }}>
                          {a.started_at ? new Date(a.started_at).toLocaleTimeString() : ''} · {a.device_fingerprint || 'Web'}
                        </div>
                      </button>
                    )
                  })
                )}
              </div>

              {selectedAttempt && (
                <div className="subcard" style={{ marginTop: 16, borderColor: 'var(--green)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b>{selectedAttempt.student_name} — To‘liq Log ({selectedAttempt.code})</b>
                    <button className="btn btn-ghost btn-sm" onClick={() => setSelectedAttempt(null)}>Yopish</button>
                  </div>
                  <div className="mut" style={{ marginTop: 6 }}>
                    Guruh: {selectedAttempt.group_name} · Imtihon: {selectedAttempt.exam_id} · Holat: {selectedAttempt.status}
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

          {/* TAB 3: RESULTS & CSV */}
          {adminTab === 'results' && (
            <section className="card" style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 20 }}>Natijalar (Faqat xodimlar uchun)</h2>
                  <p className="mut" style={{ margin: '2px 0 0' }}>O‘quvchilarga ball ko‘rsatilmaydi.</p>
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
                        <td>{Array.isArray(a.warnings) ? a.warnings.length : 0}/3</td>
                        <td><span className="chip">{a.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB 4: ACCOMMODATIONS */}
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
          {/* TAB 5: TEST MYSELF */}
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

      {/* ==================== STUDENT VIEW ==================== */}
      {view === 'student' && (
        <>
          {/* STAGE 1: LANDING */}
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

          {/* STAGE 2: VALIDATED */}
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
                    {session.exam?.level} · 10 savol (Math + English) · 20 daqiqa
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

          {/* STAGE 3: DEVICE CHECK */}
          {stage === 'check' && session && (
            <main className="container-mid">
              <div className="card">
                <h1 className="serif" style={{ fontSize: 28, margin: 0 }}>Qurilma Tekshiruvi</h1>
                <p className="mut" style={{ margin: '4px 0 16px' }}>
                  {session.name} · {session.group} · <span className="mono">{session.code}</span>
                </p>

                <div style={{ display: 'grid', gap: 8 }}>
                  <div className="subcard" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Qurilma</span>
                    <b>{/Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Phone' : 'Laptop / Desktop'}</b>
                  </div>
                  <div className="subcard" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Kamera (ixtiyoriy)</span>
                    <span>{camState}</span>
                  </div>
                  <div className="subcard" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Mikrofon (ixtiyoriy)</span>
                    <span>{micState}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={async () => {
                      try {
                        const s = await navigator.mediaDevices.getUserMedia({ video: true })
                        s.getTracks().forEach((t) => t.stop())
                        setCamState('Mavjud ✓')
                      } catch {
                        setCamState('NO CAM — NOT PENALIZED')
                      }
                    }}
                  >
                    Kamera tekshiruvi
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={async () => {
                      try {
                        const s = await navigator.mediaDevices.getUserMedia({ audio: true })
                        s.getTracks().forEach((t) => t.stop())
                        setMicState('Mavjud ✓')
                      } catch {
                        setMicState('NO MIC — NOT PENALIZED')
                      }
                    }}
                  >
                    Mikrofon tekshiruvi
                  </button>
                </div>

                <button className="btn btn-full" style={{ marginTop: 18 }} onClick={() => setStage('rules')}>
                  Qoidalarga o‘tish →
                </button>
              </div>
            </main>
          )}

          {/* STAGE 4: RULES */}
          {stage === 'rules' && session && (
            <main className="container-mid">
              <div className="card">
                <h1 className="serif" style={{ fontSize: 28, margin: 0 }}>Imtihon Qoidalari</h1>
                <ul className="mut" style={{ marginTop: 14, paddingLeft: 20, display: 'grid', gap: 8 }}>
                  <li><b style={{ color: '#fff' }}>3 ta ogohlantirish = avtomatik topshirish (FAIL).</b> Yorliq almashtirish, oynadan chiqish, nusxalash, o‘ng tugma va PrintScreen qayd etiladi.</li>
                  <li>Savollar va javob variantlari har bir o‘quvchi uchun tasodifiy tartibda beriladi.</li>
                  <li>Watermark: ismingiz va kodingiz ekranda ko‘rinib turadi.</li>
                  <li>Klaviatura: <span className="mono">1-4</span> tanlash, <span className="mono">← →</span> savollar orasida o‘tish.</li>
                  <li>Natija va to‘g‘ri javoblar o‘quvchiga ko‘rsatilmaydi — faqat ustoz ko‘radi.</li>
                </ul>
                <button className="btn btn-full" style={{ marginTop: 18 }} onClick={enterFullscreenAndBegin}>
                  Qabul qilaman — Imtihonni boshlash
                </button>
              </div>
            </main>
          )}
          {/* STAGE 5: ACTIVE EXAM */}
          {stage === 'exam' && session?.built && (
            <main className="container" style={{ userSelect: 'none' }}>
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

              {/* Sticky Exam Header */}
              <div className="card" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: timeLeft < 120 ? '#FF9497' : '#fff' }}>
                  ⏱ {mm}:{ss}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>
                  Savol {curIdx + 1}/{session.built.length} · {session.name} · {session.group}
                </div>
                <span className={`chip ${warnings.length ? 'chip-red' : 'chip-green'}`}>
                  Ogohlantirish: {warnings.length}/3
                </span>
              </div>

              {/* Progress Bar */}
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
                {/* Question Card */}
                <section className="card" style={{ position: 'relative', overflow: 'hidden' }}>
                  {/* Moving Watermark */}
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
                              disabled={locked}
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

                {/* Question Navigator Sidebar */}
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
                      onClick={() => document.documentElement.requestFullscreen().then(() => setFsOk(true)).catch(() => {})}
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

          {/* STAGE 6: DONE */}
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
