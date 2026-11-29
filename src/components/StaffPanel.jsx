import React, { useState, useMemo } from 'react'
import { APPROVED_ACCOMMODATIONS, evaluateJamalsResult, computeCheatRisk } from '../utils/security'
import { BUILTIN_BANK } from '../data/questionBank'

const LEVELS = ['Foundation', 'Bootcamp', 'Bootcamp 4 oylik', 'Pre-SAT', 'Advanced SAT']
const EXAM_TYPES = ['Midterm', 'Final', 'Retake Midterm', 'Retake Final', 'Speech Guide']

function fmtTime(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return '—'
  }
}

function getAttemptMeta(a) {
  return (a?.answers && typeof a.answers === 'object' && a.answers.meta) || {}
}

function getAttemptResponses(a) {
  if (!a?.answers || typeof a.answers !== 'object') return {}
  return a.answers.responses || a.answers
}

export default function StaffPanel({
  staffUser,
  onLogout,
  attempts,
  codes,
  exams,
  accommodations,
  roster,
  teachers,
  teacherGroups,
  customBank,
  auditLogs,
  settings,
  selectedAttempt,
  setSelectedAttempt,
  rtcStatus,
  rtcMuted,
  setRtcMuted,
  adminCamVideoRef,
  adminScreenVideoRef,
  adminAudioRef,
  onGenerateCodes,
  onSaveAttemptMeta,
  onWarnAttempt,
  onKickAttempt,
  onMuteOne,
  onMuteAll,
  onTalkToOne,
  onBroadcastMessage,
  onBanStudent,
  onUnbanStudent,
  onOverrideResult,
  onManualRegrade,
  onAddQuestion,
  onAssignTeacherGroup,
  onAddAccommodation,
  onDeleteAccommodation,
  onDeleteAttempt,
  onDeleteCode,
  onCleanupByPolicy,
  onUpdateSettings,
  onSaveStaffPassword,
  onExportCsv,
}) {
  const role = staffUser?.role || 'Admin'
  const isAdmin = role === 'Admin'
  const isProctor = role === 'Proctor'
  const isSupport = role === 'Support'
  const isTeacher = role === 'Teacher'

  const allowedTabs = useMemo(() => {
    if (isAdmin) {
      return [
        ['dashboard', '1. Dashboard'],
        ['start', '2. Start Exam'],
        ['cctv', '3. Live CCTV'],
        ['results', '4. Results & Analytics'],
        ['rankings', '5. Group Rankings'],
        ['teachers', '6. Teachers'],
        ['students', '7. Students / Bans'],
        ['bank', '8. Question Bank & Regrade'],
        ['selfies', '9. Selfies & Cleanup'],
        ['audit', '10. Logs / Audit'],
        ['settings', '11. Settings'],
      ]
    }
    if (isProctor) {
      return [
        ['dashboard', 'Dashboard'],
        ['start', 'Start Exam'],
        ['cctv', 'Live CCTV'],
      ]
    }
    if (isSupport) {
      return [
        ['dashboard', 'Dashboard'],
        ['cctv', 'Live CCTV'],
        ['audit', 'Tech Logs'],
      ]
    }
    return [
      ['dashboard', 'Dashboard'],
      ['results', 'My Results'],
      ['rankings', 'Group Rankings'],
      ['bank', 'Regrade'],
    ]
  }, [isAdmin, isProctor, isSupport])

  const [tab, setTab] = useState(allowedTabs[0][0])

  // Start Exam state
  const [exDate, setExDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [exLevel, setExLevel] = useState('Pre-SAT')
  const [exType, setExType] = useState('Midterm')
  const [exGroup, setExGroup] = useState('Pre-29')
  const [exTeacher, setExTeacher] = useState(teachers[0]?.name || 'Jamal Teacher')
  const [rosterInput, setRosterInput] = useState('')
  const [codeCount, setCodeCount] = useState(13)
  const [codeMode, setCodeMode] = useState('individual') // 'individual' | 'group'
  const [justGenerated, setJustGenerated] = useState([])

  // Admin-only Accommodation state (NO free text)
  const [accStudent, setAccStudent] = useState('')
  const [accReason, setAccReason] = useState(APPROVED_ACCOMMODATIONS[0])

  // CCTV state
  const [cctvGroup, setCctvGroup] = useState('all')
  const [noteDraft, setNoteDraft] = useState('')
  const [broadcastText, setBroadcastText] = useState('')
  const [proofModal, setProofModal] = useState(null)

  // Results filters
  const [resGroup, setResGroup] = useState('all')
  const [resTeacher, setResTeacher] = useState('all')
  const [resLevel, setResLevel] = useState('all')
  const [resExam, setResExam] = useState('all')
  const [resDate, setResDate] = useState('')
  const [resSearch, setResSearch] = useState('')

  // Modals
  const [overrideModal, setOverrideModal] = useState(null) // { attempt, decision }
  const [overrideReason, setOverrideReason] = useState('')
  const [banModal, setBanModal] = useState(null)
  const [banReason, setBanReason] = useState('')
  const [regradeAttempt, setRegradeAttempt] = useState(null)
  const [regradeEng, setRegradeEng] = useState('')
  const [regradeMath, setRegradeMath] = useState('')
  const [regradeReason, setRegradeReason] = useState('')
  const [enlargedSelfie, setEnlargedSelfie] = useState(null)

  // Rankings sort
  const [rankSort, setRankSort] = useState('total')

  // Teacher click
  const [selectedTeacher, setSelectedTeacher] = useState(null)
  const [assignGroup, setAssignGroup] = useState('Pre-29')

  // Question Bank add
  const [qSec, setQSec] = useState('Math')
  const [qMod, setQMod] = useState(1)
  const [qLevel, setQLevel] = useState('PRE-SAT')
  const [qTopic, setQTopic] = useState('')
  const [qPassage, setQPassage] = useState('')
  const [qText, setQText] = useState('')
  const [qOpts, setQOpts] = useState(['', '', '', ''])
  const [qAns, setQAns] = useState(0)
  const [qExp, setQExp] = useState('')

  // Cleanup
  const [cleanupDate, setCleanupDate] = useState('')

  // Settings
  const [breakMinDraft, setBreakMinDraft] = useState(settings.breakMin || 10)
  const [cleanupDaysDraft, setCleanupDaysDraft] = useState(settings.cleanupDays || 14)
  const [lkUrlDraft, setLkUrlDraft] = useState(settings.livekitUrl || '')
  const [lkTokenDraft, setLkTokenDraft] = useState(settings.livekitToken || '')
  const [pwUser, setPwUser] = useState('admin')
  const [pwNew, setPwNew] = useState('')

  const visibleAttempts = useMemo(() => {
    if (!isTeacher) return attempts
    const myGroups = Object.entries(teacherGroups)
      .filter(([, t]) => t === staffUser.full_name)
      .map(([g]) => g)
    return attempts.filter((a) => myGroups.includes(a.group_name) || getAttemptMeta(a).teacher === staffUser.full_name)
  }, [attempts, isTeacher, teacherGroups, staffUser.full_name])

  const allGroups = useMemo(() => {
    const s = new Set(['TEST-1', 'Foundation', 'Bootcamp', 'Bootcamp 4 oylik', 'Pre-29', 'Pre-30', 'Adv 25', 'Adv 27'])
    attempts.forEach((a) => a.group_name && s.add(a.group_name))
    codes.forEach((c) => c.group_name && s.add(c.group_name))
    return [...s]
  }, [attempts, codes])

  const todayStr = new Date().toISOString().slice(0, 10)
  const todayAttempts = visibleAttempts.filter((a) => (a.started_at || '').slice(0, 10) === todayStr)
  const liveNow = visibleAttempts.filter((a) => a.status === 'in_progress')
  const activeWarnings = liveNow.reduce((acc, a) => acc + (Array.isArray(a.warnings) ? a.warnings.length : 0), 0)
  const todayDone = todayAttempts.filter((a) => a.status !== 'in_progress')
  const todayPassed = todayDone.filter((a) => {
    const m = getAttemptMeta(a)
    return evaluateJamalsResult({
      readingPct: m.readingPct ?? a.english_pct,
      writingPct: m.writingPct ?? a.english_pct,
      mathPct: a.math_pct,
      status: a.status,
      override: m.override,
    }).passed
  })
  const passRateToday = todayDone.length ? Math.round((todayPassed.length / todayDone.length) * 100) : 0

  // Sorted & filtered results
  const filteredResults = useMemo(() => {
    return visibleAttempts
      .filter((a) => {
        const m = getAttemptMeta(a)
        if (resGroup !== 'all' && a.group_name !== resGroup) return false
        if (resTeacher !== 'all' && (m.teacher || teacherGroups[a.group_name] || '') !== resTeacher) return false
        if (resLevel !== 'all' && (m.level || '') !== resLevel) return false
        if (resExam !== 'all' && a.exam_id !== resExam) return false
        if (resDate && (a.started_at || '').slice(0, 10) !== resDate) return false
        if (resSearch) {
          const q = resSearch.toLowerCase()
          if (!(a.student_name || '').toLowerCase().includes(q) && !(a.code || '').toLowerCase().includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        const gCmp = (a.group_name || '').localeCompare(b.group_name || '')
        if (gCmp !== 0) return gCmp
        return (a.student_name || '').localeCompare(b.student_name || '')
      })
  }, [visibleAttempts, resGroup, resTeacher, resLevel, resExam, resDate, resSearch, teacherGroups])

  // Group Rankings
  const groupRankings = useMemo(() => {
    const byGroup = {}
    visibleAttempts.forEach((a) => {
      const g = a.group_name || 'Unknown'
      if (!byGroup[g]) byGroup[g] = []
      byGroup[g].push(a)
    })
    const rows = Object.entries(byGroup).map(([group, list]) => {
      const finished = list.filter((a) => a.status !== 'in_progress')
      const evaluated = finished.map((a) => {
        const m = getAttemptMeta(a)
        const ev = evaluateJamalsResult({
          readingPct: m.readingPct ?? a.english_pct,
          writingPct: m.writingPct ?? a.english_pct,
          mathPct: a.math_pct,
          status: a.status,
          override: m.override,
        })
        return { a, ev }
      })
      const n = evaluated.length || 1
      const avgEng = evaluated.reduce((s, x) => s + x.ev.englishPct, 0) / n
      const avgMath = evaluated.reduce((s, x) => s + x.ev.mathPct, 0) / n
      const avgTotal = evaluated.reduce((s, x) => s + x.ev.totalPct, 0) / n
      const passRate = evaluated.length ? (evaluated.filter((x) => x.ev.passed).length / evaluated.length) * 100 : 0
      const sorted = [...evaluated].sort((x, y) => y.ev.totalPct - x.ev.totalPct)
      return {
        group,
        teacher: teacherGroups[group] || getAttemptMeta(list[0]).teacher || 'Unassigned',
        level: getAttemptMeta(list[0]).level || 'PRE-SAT',
        avgEng,
        avgMath,
        avgTotal,
        passRate,
        top: sorted[0] ? `${sorted[0].a.student_name} (${sorted[0].ev.totalPct.toFixed(1)}%)` : '—',
        bottom: sorted.length ? `${sorted[sorted.length - 1].a.student_name} (${sorted[sorted.length - 1].ev.totalPct.toFixed(1)}%)` : '—',
      }
    })
    rows.sort((a, b) => (rankSort === 'pass' ? b.passRate - a.passRate : b.avgTotal - a.avgTotal))
    return rows
  }, [visibleAttempts, teacherGroups, rankSort])

  function renderStatusBadge(a) {
    const m = getAttemptMeta(a)
    if (a.status === 'in_progress') return <span className="chip chip-green">IN PROGRESS</span>
    const ev = evaluateJamalsResult({
      readingPct: m.readingPct ?? a.english_pct,
      writingPct: m.writingPct ?? a.english_pct,
      mathPct: a.math_pct,
      status: a.status,
      override: m.override,
    })
    if (ev.label === 'BANNED') return <span className="chip chip-red">BANNED</span>
    if (ev.label === 'BORDERLINE') return <span className="chip chip-amber">BORDERLINE</span>
    if (ev.label === 'PASS') return <span className="chip chip-green">PASS{ev.overridden ? ' (OVR)' : ''}</span>
    return <span className="chip chip-red">FAIL{ev.overridden ? ' (OVR)' : ''}</span>
  }

  return (
    <main className="container">
      {/* Staff Top Bar */}
      <div className="card" style={{ padding: '14px 18px', marginBottom: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <b style={{ fontSize: 16 }}>{staffUser.full_name}</b>{' '}
            <span className="chip chip-green" style={{ marginLeft: 6 }}>{role.toUpperCase()}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onLogout}>Chiqish</button>
        </div>
        <div className="tabs" style={{ marginTop: 12 }}>
          {allowedTabs.map(([id, label]) => (
            <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="card">
          <h2 style={{ margin: 0 }}>Dashboard — Bugungi Holat</h2>
          <div className="kpi-grid">
            <div className="kpi"><div className="kpi-label">Bugungi urinishlar</div><div className="kpi-val">{todayAttempts.length}</div></div>
            <div className="kpi"><div className="kpi-label">Faol / Ishlatilmagan kodlar</div><div className="kpi-val" style={{ color: 'var(--green)' }}>{codes.filter((c) => !c.is_burned).length}</div></div>
            <div className="kpi"><div className="kpi-label">Ishlatilgan kodlar</div><div className="kpi-val">{codes.filter((c) => c.is_burned).length}</div></div>
            <div className="kpi"><div className="kpi-label">Hozir jonli (Live)</div><div className="kpi-val" style={{ color: 'var(--green)' }}>{liveNow.length}</div></div>
            <div className="kpi"><div className="kpi-label">Faol ogohlantirishlar</div><div className="kpi-val" style={{ color: activeWarnings ? '#FF9497' : '#fff' }}>{activeWarnings}</div></div>
            <div className="kpi"><div className="kpi-label">Bugungi Pass Rate</div><div className="kpi-val">{passRateToday}%</div></div>
          </div>
        </div>
      )}

      {/* 2. START EXAM */}
      {tab === 'start' && (
        <div className="card">
          <h2 style={{ margin: '0 0 12px' }}>Start Exam — Imtihon va Kod Yaratish</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <div>
              <label className="kpi-label">Sana (Date)</label>
              <input type="date" value={exDate} onChange={(e) => setExDate(e.target.value)} />
            </div>
            <div>
              <label className="kpi-label">Level</label>
              <select value={exLevel} onChange={(e) => setExLevel(e.target.value)}>
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="kpi-label">Exam</label>
              <select value={exType} onChange={(e) => setExType(e.target.value)}>
                {EXAM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="kpi-label">Guruh</label>
              <input value={exGroup} onChange={(e) => setExGroup(e.target.value)} placeholder="Pre-29" />
            </div>
            <div>
              <label className="kpi-label">Teacher Assigned</label>
              <select value={exTeacher} onChange={(e) => setExTeacher(e.target.value)}>
                {teachers.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="kpi-label">Kod turi</label>
              <select value={codeMode} onChange={(e) => setCodeMode(e.target.value)}>
                <option value="individual">Individual (1 kod = 1 o‘quvchi)</option>
                <option value="group">Group Roster Dropdown</option>
              </select>
            </div>
            <div>
              <label className="kpi-label">Nechta kod (istalgan son)</label>
              <input type="number" min={1} max={200} value={codeCount} onChange={(e) => setCodeCount(Number(e.target.value) || 1)} />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <label className="kpi-label">O‘quvchilar ro‘yxati (har qatorga 1 ta haqiqiy ism — mock ismlar taqiqlangan)</label>
            <textarea
              rows={4}
              value={rosterInput}
              onChange={(e) => setRosterInput(e.target.value)}
              placeholder={'Azizbek Karimov\nMadina Rustamova\nSardorbek Alimov'}
            />
          </div>

          <button
            className="btn"
            style={{ marginTop: 12 }}
            onClick={async () => {
              const names = rosterInput.split('\n').map((s) => s.trim()).filter(Boolean)
              const created = await onGenerateCodes({
                date: exDate,
                level: exLevel,
                examType: exType,
                group: exGroup.trim(),
                teacher: exTeacher,
                names,
                count: codeCount,
                mode: codeMode,
              })
              if (created?.length) setJustGenerated(created)
            }}
          >
            Generate {codeCount} Codes
          </button>

          {justGenerated.length > 0 && (
            <div className="subcard" style={{ marginTop: 14, borderColor: 'var(--green)' }}>
              <b>Yangi yaratilgan kodlar ({justGenerated.length}):</b>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {justGenerated.map((c) => (
                  <span key={c.code} className="chip chip-green mono">
                    {c.code}{c.studentName ? ` (${c.studentName})` : ''}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Admin-only Accommodations (Dropdown only, zero student input) */}
          {isAdmin && (
            <div className="subcard" style={{ marginTop: 18 }}>
              <b>Imtiyozlar (Faqat Admin — Dropdown orqali)</b>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                <input
                  style={{ flex: 1, minWidth: 180 }}
                  placeholder="O‘quvchi ismi (Roster dan)"
                  value={accStudent}
                  onChange={(e) => setAccStudent(e.target.value)}
                />
                <select style={{ flex: 1, minWidth: 220 }} value={accReason} onChange={(e) => setAccReason(e.target.value)}>
                  {APPROVED_ACCOMMODATIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    if (!accStudent.trim()) return
                    onAddAccommodation({ student_name: accStudent.trim(), reason: accReason })
                    setAccStudent('')
                  }}
                >
                  Qo‘shish
                </button>
              </div>
              <div style={{ marginTop: 10, display: 'grid', gap: 6 }}>
                {accommodations.map((ac) => (
                  <div key={ac.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                    <span><b>{ac.student_name}</b> — {ac.reason}</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => onDeleteAccommodation(ac.id)}>O‘chirish</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ marginTop: 16 }}>
            <b>Faol kodlar ({codes.filter((c) => !c.is_burned).length})</b>
            <div style={{ display: 'grid', gap: 6, marginTop: 8, maxHeight: 240, overflowY: 'auto' }}>
              {codes.filter((c) => !c.is_burned).map((c) => (
                <div key={c.code} className="subcard" style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', fontSize: 13 }}>
                  <span className="mono"><b>{c.code}</b> · {c.group_name} · {c.exam_id}</span>
                  {isAdmin && <button className="btn btn-ghost btn-sm" onClick={() => onDeleteCode(c.code)}>O‘chirish</button>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. LIVE MONITORING / CCTV */}
      {tab === 'cctv' && (
        <div className="card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <h2 style={{ margin: 0 }}>Live Monitoring / CCTV (LiveKit + 5s Heartbeat)</h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select style={{ width: 'auto' }} value={cctvGroup} onChange={(e) => setCctvGroup(e.target.value)}>
                <option value="all">Barcha guruhlar</option>
                {allGroups.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
              <button className="btn btn-ghost btn-sm" onClick={onMuteAll}>Mute All</button>
              <input
                style={{ width: 180 }}
                placeholder="Broadcast xabar..."
                value={broadcastText}
                onChange={(e) => setBroadcastText(e.target.value)}
              />
              <button className="btn btn-sm" onClick={() => { if (broadcastText.trim()) { onBroadcastMessage(broadcastText.trim()); setBroadcastText('') } }}>
                Broadcast
              </button>
            </div>
          </div>

          <div className="grid-cards" style={{ marginTop: 14 }}>
            {visibleAttempts
              .filter((a) => cctvGroup === 'all' || a.group_name === cctvGroup)
              .map((a) => {
                const m = getAttemptMeta(a)
                const lastSeenMs = a.last_seen ? new Date(a.last_seen).getTime() : 0
                const isStale = a.status === 'in_progress' && lastSeenMs > 0 && Date.now() - lastSeenMs > 15000
                const isOffline = a.status !== 'in_progress' || isStale
                const offlineLabel =
                  a.status === 'KICKED'
                    ? 'KICKED'
                    : a.status === 'in_progress'
                    ? 'DISCONNECTED'
                    : 'SUBMITTED'
                const leftAt = fmtTime(a.submitted_at || a.last_seen)
                const risk = computeCheatRisk({
                  warnings: a.warnings,
                  blurCount: m.blurLogs?.length || 0,
                  faceConfidence: m.faceConfidence ?? null,
                  micSilentAlerts: m.micSilentAlerts || 0,
                  status: a.status,
                })
                const warnLen = Array.isArray(a.warnings) ? a.warnings.length : 0
                return (
                  <div
                    key={a.id}
                    className="subcard"
                    onClick={() => setSelectedAttempt(a)}
                    style={{
                      cursor: 'pointer',
                      borderColor: selectedAttempt?.id === a.id ? 'var(--green)' : isOffline ? '#4A5550' : 'var(--line)',
                      background: isOffline ? '#1C2220' : 'var(--input-bg)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <b>{a.student_name}</b>
                      <span className={`chip ${risk.level === 'RED' ? 'chip-red' : risk.level === 'YELLOW' ? 'chip-amber' : 'chip-green'}`}>
                        {risk.label}
                      </span>
                    </div>
                    <div className="mut" style={{ fontSize: 12, marginTop: 4 }}>
                      {a.group_name} · <span className="mono">{a.code}</span>
                    </div>

                    {/* Strict >15s Offline Rule: grey tile, NO last photo */}
                    {isOffline ? (
                      <div
                        style={{
                          marginTop: 10,
                          height: 92,
                          borderRadius: 8,
                          background: '#2A302E',
                          border: '1px solid #4A5550',
                          display: 'grid',
                          placeItems: 'center',
                          textAlign: 'center',
                          padding: 8,
                        }}
                      >
                        <div className="mono" style={{ fontWeight: 800, color: '#D0D7D4', fontSize: 13 }}>
                          OFFLINE · {offlineLabel}
                        </div>
                        <div className="mut" style={{ fontSize: 11 }}>Left at {leftAt}</div>
                      </div>
                    ) : (
                      <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: '#0F1815', border: '1px solid var(--green)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                          <span style={{ color: 'var(--green)', fontWeight: 800 }}>● LIVE STREAM</span>
                          <span className="mono">MIC: {a.mic_level || 0}%</span>
                        </div>
                        <div style={{ height: 6, background: '#1A2A25', borderRadius: 4, marginTop: 6, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${Math.min(100, a.mic_level || 0)}%`, background: 'var(--green)' }} />
                        </div>
                        <div className="mut" style={{ fontSize: 11, marginTop: 6 }}>
                          {a.device_fingerprint || 'LiveKit Active'}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12 }}>
                      <span>{renderStatusBadge(a)}</span>
                      <span style={{ color: warnLen ? '#FF9497' : 'var(--muted)' }}>Ogohlantirish: {warnLen}/3</span>
                    </div>
                  </div>
                )
              })}
          </div>

          {selectedAttempt && (
            <div className="subcard" style={{ marginTop: 16, borderColor: 'var(--green)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <b>{selectedAttempt.student_name}</b> ({selectedAttempt.code}) —{' '}
                  <span className="chip chip-green">{rtcStatus === 'live' ? '● LIVE VIDEO (<200ms)' : 'LiveKit / Heartbeat'}</span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => setRtcMuted((m) => !m)}>
                    {rtcMuted ? '🔇 Unmute Audio' : '🔊 Mute Audio'}
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => onMuteOne(selectedAttempt)}>Mute One</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => onTalkToOne(selectedAttempt)}>Talk to One</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => onWarnAttempt(selectedAttempt, 'Proctor manual warning')}>Warn</button>
                  <button className="btn btn-red btn-sm" onClick={() => onKickAttempt(selectedAttempt)}>Kick</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setSelectedAttempt(null)}>Yopish</button>
                </div>
              </div>

              {selectedAttempt.status === 'in_progress' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10, marginTop: 12 }}>
                  <video ref={adminCamVideoRef} autoPlay playsInline muted style={{ width: '100%', borderRadius: 8, background: '#0F1815', minHeight: 150, objectFit: 'cover' }} />
                  <video ref={adminScreenVideoRef} autoPlay playsInline muted style={{ width: '100%', borderRadius: 8, background: '#0F1815', minHeight: 150, objectFit: 'contain' }} />
                  <audio ref={adminAudioRef} autoPlay muted={rtcMuted} style={{ display: 'none' }} />
                </div>
              )}

              {/* Proctor Notes */}
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <input placeholder="Proctor note qo‘shish..." value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} />
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    if (!noteDraft.trim()) return
                    const m = getAttemptMeta(selectedAttempt)
                    const nextNotes = [...(m.proctorNotes || []), { text: noteDraft.trim(), by: staffUser.full_name, at: new Date().toLocaleTimeString() }]
                    onSaveAttemptMeta(selectedAttempt.id, { ...m, proctorNotes: nextNotes })
                    setNoteDraft('')
                  }}
                >
                  Save Note
                </button>
              </div>

              {/* Warnings with clickable proof */}
              <div style={{ marginTop: 12 }}>
                <b>Ogohlantirishlar (Dalil bilan):</b>
                {(selectedAttempt.warnings || []).length === 0 ? (
                  <p className="mut">Ogohlantirish yo‘q.</p>
                ) : (
                  (selectedAttempt.warnings || []).map((w, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, fontSize: 13 }}>
                      <span>• [{w.at}] {w.reason} {w.questionId ? `(${w.questionId})` : ''}</span>
                      <button className="btn btn-ghost btn-sm" onClick={() => setProofModal(w)}>Dalilni ko‘rish</button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. RESULTS & ANALYTICS */}
      {tab === 'results' && (
        <div className="card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
            <h2 style={{ margin: 0 }}>Results & Analytics</h2>
            <button className="btn btn-sm" onClick={() => onExportCsv(filteredResults)}>Export CSV</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8, marginTop: 12 }}>
            <select value={resGroup} onChange={(e) => setResGroup(e.target.value)}>
              <option value="all">Barcha guruhlar</option>
              {allGroups.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            <select value={resTeacher} onChange={(e) => setResTeacher(e.target.value)}>
              <option value="all">Barcha o‘qituvchilar</option>
              {teachers.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
            </select>
            <select value={resLevel} onChange={(e) => setResLevel(e.target.value)}>
              <option value="all">Barcha levellar</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <select value={resExam} onChange={(e) => setResExam(e.target.value)}>
              <option value="all">Barcha imtihonlar</option>
              {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.title}</option>)}
            </select>
            <input type="date" value={resDate} onChange={(e) => setResDate(e.target.value)} />
            <input placeholder="Ism yoki kod qidirish..." value={resSearch} onChange={(e) => setResSearch(e.target.value)} />
          </div>

          <div className="table-wrap" style={{ marginTop: 14 }}>
            <table>
              <thead>
                <tr>
                  <th>Group</th><th>Name</th><th>Code</th><th>Teacher</th>
                  <th>English %</th><th>Math %</th><th>Total %</th><th>Status</th>
                  <th>Time</th><th>Warn</th><th>Risk</th><th>Selfie</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((a) => {
                  const m = getAttemptMeta(a)
                  const ev = evaluateJamalsResult({
                    readingPct: m.readingPct ?? a.english_pct,
                    writingPct: m.writingPct ?? a.english_pct,
                    mathPct: a.math_pct,
                    status: a.status,
                    override: m.override,
                  })
                  const risk = computeCheatRisk({ warnings: a.warnings, blurCount: m.blurLogs?.length || 0, faceConfidence: m.faceConfidence ?? null, status: a.status })
                  return (
                    <tr key={a.id}>
                      <td>{a.group_name}</td>
                      <td><b>{a.student_name}</b></td>
                      <td className="mono">{a.code}</td>
                      <td>{m.teacher || teacherGroups[a.group_name] || '—'}</td>
                      <td>{ev.englishPct.toFixed(1)}%</td>
                      <td>{ev.mathPct.toFixed(1)}%</td>
                      <td><b>{ev.totalPct.toFixed(1)}%</b></td>
                      <td>{renderStatusBadge(a)}</td>
                      <td>{fmtTime(a.submitted_at || a.started_at)}</td>
                      <td>{(a.warnings || []).length}/3</td>
                      <td><span className={`chip ${risk.level === 'RED' ? 'chip-red' : risk.level === 'YELLOW' ? 'chip-amber' : 'chip-green'}`}>{risk.label}</span></td>
                      <td>
                        {m.selfieUrl ? (
                          <img src={m.selfieUrl} alt="Selfie" style={{ width: 40, height: 30, objectFit: 'cover', borderRadius: 4, cursor: 'pointer' }} onClick={() => setEnlargedSelfie({ attempt: a, url: m.selfieUrl, conf: m.faceConfidence })} />
                        ) : 'NO CAM'}
                      </td>
                      <td style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => { setRegradeAttempt(a); setRegradeEng(String(ev.englishPct)); setRegradeMath(String(ev.mathPct)); setTab('bank') }}>Regrade</button>
                        {(ev.borderline || !ev.passed) && (isAdmin || isTeacher) && (
                          <button className="btn btn-sm" onClick={() => setOverrideModal({ attempt: a, decision: 'PASS' })}>OVERRIDE PASS</button>
                        )}
                        {ev.passed && isAdmin && (
                          <button className="btn btn-red btn-sm" onClick={() => setOverrideModal({ attempt: a, decision: 'FAIL' })}>OVERRIDE FAIL</button>
                        )}
                        {isAdmin && a.status !== 'BANNED' && (
                          <button className="btn btn-red btn-sm" onClick={() => setBanModal(a)}>Ban</button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. GROUP RANKINGS */}
      {tab === 'rankings' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ margin: 0 }}>Group Rankings</h2>
            <select style={{ width: 'auto' }} value={rankSort} onChange={(e) => setRankSort(e.target.value)}>
              <option value="total">Sort by Avg Total %</option>
              <option value="pass">Sort by Pass Rate %</option>
            </select>
          </div>
          <div className="table-wrap" style={{ marginTop: 14 }}>
            <table>
              <thead>
                <tr>
                  <th>Rank</th><th>Group</th><th>Teacher Assigned</th><th>Level</th>
                  <th>Avg English %</th><th>Avg Math %</th><th>Avg Total %</th><th>Pass Rate %</th>
                  <th>Top Student</th><th>Bottom Student</th>
                </tr>
              </thead>
              <tbody>
                {groupRankings.map((r, i) => (
                  <tr key={r.group}>
                    <td><b>#{i + 1}</b></td>
                    <td><b>{r.group}</b></td>
                    <td>{r.teacher}</td>
                    <td>{r.level}</td>
                    <td>{r.avgEng.toFixed(1)}%</td>
                    <td>{r.avgMath.toFixed(1)}%</td>
                    <td><b>{r.avgTotal.toFixed(1)}%</b></td>
                    <td><span className="chip chip-green">{r.passRate.toFixed(0)}%</span></td>
                    <td>{r.top}</td>
                    <td>{r.bottom}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. TEACHERS */}
      {tab === 'teachers' && (
        <div className="card">
          <h2 style={{ margin: '0 0 12px' }}>Teachers</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Teacher Name</th><th>Groups Taught</th><th>Assigned This Sunday</th>
                  <th>Exams Proctored</th><th>Avg Pass Rate</th><th>Students Taught</th><th>Assign Group</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((t) => {
                  const tAttempts = attempts.filter((a) => getAttemptMeta(a).teacher === t.name || teacherGroups[a.group_name] === t.name)
                  const tGroups = [...new Set([...Object.entries(teacherGroups).filter(([, n]) => n === t.name).map(([g]) => g), ...tAttempts.map((a) => a.group_name)])]
                  const done = tAttempts.filter((a) => a.status !== 'in_progress')
                  const passed = done.filter((a) => a.passed).length
                  const pr = done.length ? Math.round((passed / done.length) * 100) : 0
                  return (
                    <tr key={t.name}>
                      <td><button className="btn btn-ghost btn-sm" onClick={() => setSelectedTeacher(t.name)}>{t.name}</button></td>
                      <td>{tGroups.join(', ') || '—'}</td>
                      <td>{tGroups.length}</td>
                      <td>{tAttempts.length}</td>
                      <td>{pr}%</td>
                      <td>{new Set(tAttempts.map((a) => a.student_name)).size}</td>
                      <td style={{ display: 'flex', gap: 6 }}>
                        <select style={{ width: 'auto' }} value={assignGroup} onChange={(e) => setAssignGroup(e.target.value)}>
                          {allGroups.map((g) => <option key={g} value={g}>{g}</option>)}
                        </select>
                        <button className="btn btn-sm" onClick={() => onAssignTeacherGroup(assignGroup, t.name)}>Assign</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {selectedTeacher && (
            <div className="subcard" style={{ marginTop: 14 }}>
              <b>{selectedTeacher} — O‘quvchilar va Natijalar</b>
              <div style={{ marginTop: 8, fontSize: 13 }}>
                {attempts.filter((a) => getAttemptMeta(a).teacher === selectedTeacher || teacherGroups[a.group_name] === selectedTeacher).map((a) => (
                  <div key={a.id}>{a.group_name} · {a.student_name} · {renderStatusBadge(a)}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. STUDENTS / ROSTER / BANS */}
      {tab === 'students' && (
        <div className="card">
          <h2 style={{ margin: '0 0 12px' }}>Students / Roster / Bans</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Group</th><th>Code</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td><b>{a.student_name}</b></td>
                    <td>{a.group_name}</td>
                    <td className="mono">{a.code}</td>
                    <td>{a.status === 'BANNED' ? <span className="chip chip-red">BANNED</span> : <span className="chip chip-green">Active</span>}</td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      {a.status !== 'BANNED' ? (
                        <button className="btn btn-red btn-sm" onClick={() => setBanModal(a)}>Ban</button>
                      ) : (
                        <button className="btn btn-ghost btn-sm" onClick={() => onUnbanStudent(a)}>Unban</button>
                      )}
                      <button className="btn btn-ghost btn-sm" onClick={() => onDeleteAttempt(a.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. QUESTION BANK + REGRADE */}
      {tab === 'bank' && (
        <div className="card">
          <h2 style={{ margin: '0 0 12px' }}>Question Bank ({customBank.length + BUILTIN_BANK.length} ta savol) & Regrade</h2>
          {isAdmin && (
            <div className="subcard" style={{ marginBottom: 16 }}>
              <b>Yangi savol qo‘shish</b>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, marginTop: 8 }}>
                <select value={qSec} onChange={(e) => setQSec(e.target.value)}><option value="Reading">Reading</option><option value="Writing">Writing</option><option value="Math">Math</option></select>
                <select value={qMod} onChange={(e) => setQMod(Number(e.target.value))}><option value={1}>Module 1</option><option value={2}>Module 2</option></select>
                <select value={qLevel} onChange={(e) => setQLevel(e.target.value)}><option value="FOUNDATION">FOUNDATION</option><option value="BOOTCAMP">BOOTCAMP</option><option value="PRE-SAT">PRE-SAT</option><option value="ADVANCED">ADVANCED</option></select>
                <input placeholder="Topic" value={qTopic} onChange={(e) => setQTopic(e.target.value)} />
              </div>
              <textarea rows={2} style={{ marginTop: 8 }} placeholder="Passage (ixtiyoriy)" value={qPassage} onChange={(e) => setQPassage(e.target.value)} />
              <textarea rows={2} style={{ marginTop: 8 }} placeholder="Savol matni" value={qText} onChange={(e) => setQText(e.target.value)} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
                {qOpts.map((o, idx) => (
                  <input key={idx} placeholder={`Variant ${'ABCD'[idx]}`} value={o} onChange={(e) => { const n = [...qOpts]; n[idx] = e.target.value; setQOpts(n) }} />
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <select style={{ width: 'auto' }} value={qAns} onChange={(e) => setQAns(Number(e.target.value))}>
                  <option value={0}>To‘g‘ri: A</option><option value={1}>To‘g‘ri: B</option><option value={2}>To‘g‘ri: C</option><option value={3}>To‘g‘ri: D</option>
                </select>
                <input placeholder="Explanation" value={qExp} onChange={(e) => setQExp(e.target.value)} />
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    if (!qText.trim() || qOpts.some((x) => !x.trim())) return
                    onAddQuestion({ id: `C-${Date.now()}`, sec: qSec, module: qMod, level: qLevel, topic: qTopic || 'General', passage: qPassage || undefined, q: qText, opts: qOpts, a: qAns, explanation: qExp })
                    setQText(''); setQPassage(''); setQOpts(['', '', '', '']); setQExp('')
                  }}
                >
                  Qo‘shish
                </button>
              </div>
            </div>
          )}

          {regradeAttempt ? (
            <div className="subcard" style={{ borderColor: 'var(--green)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b>Regrade: {regradeAttempt.student_name} ({regradeAttempt.code})</b>
                <button className="btn btn-ghost btn-sm" onClick={() => setRegradeAttempt(null)}>Yopish</button>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                <input style={{ width: 120 }} type="number" placeholder="English %" value={regradeEng} onChange={(e) => setRegradeEng(e.target.value)} />
                <input style={{ width: 120 }} type="number" placeholder="Math %" value={regradeMath} onChange={(e) => setRegradeMath(e.target.value)} />
                <input style={{ flex: 1 }} placeholder="Regrade sababi (majburiy)" value={regradeReason} onChange={(e) => setRegradeReason(e.target.value)} />
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    if (!regradeReason.trim()) return
                    onManualRegrade(regradeAttempt, Number(regradeEng), Number(regradeMath), regradeReason.trim())
                    setRegradeAttempt(null); setRegradeReason('')
                  }}
                >
                  Save Regrade
                </button>
              </div>
              <div style={{ marginTop: 12, display: 'grid', gap: 8, maxHeight: 360, overflowY: 'auto' }}>
                {(getAttemptMeta(regradeAttempt).questionOrder || BUILTIN_BANK.slice(0, 10)).map((q, idx) => {
                  const resp = getAttemptResponses(regradeAttempt)[idx]
                  return (
                    <div key={q.id || idx} className="subcard" style={{ fontSize: 13 }}>
                      <b>{idx + 1}. [{q.sec}] {q.q}</b>
                      <div className="mut" style={{ marginTop: 4 }}>
                        O‘quvchi javobi: <b>{resp !== undefined ? (q.shuffledOpts?.[resp] || q.opts?.[resp] || resp) : 'Javob yo‘q'}</b> ·
                        To‘g‘ri javob: <b style={{ color: 'var(--green)' }}>{q.shuffledOpts?.[q.correctIdx] ?? q.opts?.[q.a]}</b>
                      </div>
                      {q.explanation && <div className="mut" style={{ fontSize: 12, marginTop: 2 }}>Izoh: {q.explanation}</div>}
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <p className="mut">Regrade qilish uchun Results & Analytics bo‘limidan o‘quvchi ustidagi "Regrade" tugmasini bosing.</p>
          )}
        </div>
      )}

      {/* 9. CCTV / SELFIES / CLEANUP */}
      {tab === 'selfies' && (
        <div className="card">
          <h2 style={{ margin: '0 0 12px' }}>Random Selfies & Cleanup (14-day retention)</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            <input type="date" style={{ width: 'auto' }} value={cleanupDate} onChange={(e) => setCleanupDate(e.target.value)} />
            <button className="btn btn-red btn-sm" onClick={() => onCleanupByPolicy({ beforeDate: cleanupDate })}>
              Tanlangan sanadan oldingi rasmlarni tozalash
            </button>
          </div>
          <div className="grid-cards">
            {attempts.filter((a) => getAttemptMeta(a).selfieUrl).map((a) => {
              const m = getAttemptMeta(a)
              return (
                <div key={a.id} className="subcard">
                  <b>{a.student_name}</b> ({a.code})
                  <img
                    src={m.selfieUrl}
                    alt="Selfie"
                    style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: 8, marginTop: 8, cursor: 'pointer' }}
                    onClick={() => setEnlargedSelfie({ attempt: a, url: m.selfieUrl, conf: m.faceConfidence })}
                  />
                  <div className="mut" style={{ fontSize: 12, marginTop: 6 }}>
                    Face Match: <b>{m.faceConfidence ?? '—'}%</b> · Liveness: {m.livenessOk ? 'OK' : 'Check'}
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <button className="btn btn-red btn-sm" onClick={() => setBanModal(a)}>Ban After Results</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => onSaveAttemptMeta(a.id, { ...m, selfieUrl: null })}>Delete Selfie</button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* 10. LOGS / AUDIT */}
      {tab === 'audit' && (
        <div className="card">
          <h2 style={{ margin: '0 0 12px' }}>Logs / Audit Trail</h2>
          <div style={{ display: 'grid', gap: 6, maxHeight: 460, overflowY: 'auto' }}>
            {auditLogs.length === 0 ? <p className="mut">Loglar yo‘q.</p> : auditLogs.map((l, i) => (
              <div key={i} className="subcard" style={{ fontSize: 13 }}>
                <span className="mono mut">[{l.at}]</span> <b>{l.by}</b> — {l.action}: {l.detail}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 11. SETTINGS */}
      {tab === 'settings' && (
        <div className="card">
          <h2 style={{ margin: '0 0 12px' }}>Settings</h2>
          <div style={{ display: 'grid', gap: 12, maxWidth: 520 }}>
            <div>
              <label className="kpi-label">Break Time (daqiqa, default 10)</label>
              <input type="number" value={breakMinDraft} onChange={(e) => setBreakMinDraft(Number(e.target.value) || 10)} />
            </div>
            <div>
              <label className="kpi-label">Auto-cleanup kunlari (default 14)</label>
              <input type="number" value={cleanupDaysDraft} onChange={(e) => setCleanupDaysDraft(Number(e.target.value) || 14)} />
            </div>
            <div>
              <label className="kpi-label">LiveKit Server URL (wss://...)</label>
              <input value={lkUrlDraft} onChange={(e) => setLkUrlDraft(e.target.value)} placeholder="wss://your-project.livekit.cloud" />
            </div>
            <div>
              <label className="kpi-label">LiveKit Token (ixtiyoriy)</label>
              <input value={lkTokenDraft} onChange={(e) => setLkTokenDraft(e.target.value)} placeholder="eyJ..." />
            </div>
            <button className="btn" onClick={() => onUpdateSettings({ breakMin: breakMinDraft, cleanupDays: cleanupDaysDraft, livekitUrl: lkUrlDraft.trim(), livekitToken: lkTokenDraft.trim() })}>
              Save Settings
            </button>

            <div className="subcard" style={{ marginTop: 8 }}>
              <b>Parolni o‘zgartirish</b>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <select style={{ width: 'auto' }} value={pwUser} onChange={(e) => setPwUser(e.target.value)}>
                  <option value="admin">rahbar (Admin)</option>
                  <option value="proctor">proctor (Proctor)</option>
                  <option value="support">support (Support)</option>
                  <option value="teacher">teacher (Teacher)</option>
                </select>
                <input type="password" placeholder="Yangi parol" value={pwNew} onChange={(e) => setPwNew(e.target.value)} />
                <button className="btn btn-sm" onClick={() => { if (pwNew.trim()) { onSaveStaffPassword(pwUser, pwNew.trim()); setPwNew('') } }}>Saqlash</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Override Modal */}
      {overrideModal && (
        <div className="modal-backdrop">
          <div className="card" style={{ maxWidth: 440, width: '100%' }}>
            <h3 style={{ marginTop: 0 }}>OVERRIDE TO {overrideModal.decision} — {overrideModal.attempt.student_name}</h3>
            <input placeholder='Sabab (masalan: "Good student, 1 point below, teacher decision")' value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} />
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="btn" onClick={() => { if (overrideReason.trim()) { onOverrideResult(overrideModal.attempt, overrideModal.decision, overrideReason.trim()); setOverrideModal(null); setOverrideReason('') } }}>Tasdiqlash</button>
              <button className="btn btn-ghost" onClick={() => setOverrideModal(null)}>Bekor qilish</button>
            </div>
          </div>
        </div>
      )}

      {/* Ban Modal */}
      {banModal && (
        <div className="modal-backdrop">
          <div className="card" style={{ maxWidth: 440, width: '100%' }}>
            <h3 style={{ marginTop: 0 }}>BAN STUDENT — {banModal.student_name}</h3>
            <input placeholder="Ban sababi (majburiy)" value={banReason} onChange={(e) => setBanReason(e.target.value)} />
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="btn btn-red" onClick={() => { if (banReason.trim()) { onBanStudent(banModal, banReason.trim()); setBanModal(null); setBanReason('') } }}>Ban & Invalidate</button>
              <button className="btn btn-ghost" onClick={() => setBanModal(null)}>Bekor qilish</button>
            </div>
          </div>
        </div>
      )}

      {/* Warning Proof Modal */}
      {proofModal && (
        <div className="modal-backdrop">
          <div className="card" style={{ maxWidth: 480, width: '100%' }}>
            <h3 style={{ marginTop: 0 }}>Ogohlantirish Dalili</h3>
            <p><b>Sabab:</b> {proofModal.reason}</p>
            <p><b>Vaqt:</b> {proofModal.at} · <b>Savol:</b> {proofModal.questionId || '—'}</p>
            {proofModal.processName && <p><b>Ilova:</b> {proofModal.processName}</p>}
            {proofModal.proofImg && <img src={proofModal.proofImg} alt="Proof" style={{ width: '100%', borderRadius: 8, marginTop: 8 }} />}
            <button className="btn btn-full" style={{ marginTop: 12 }} onClick={() => setProofModal(null)}>Yopish</button>
          </div>
        </div>
      )}

      {/* Enlarged Selfie Modal */}
      {enlargedSelfie && (
        <div className="modal-backdrop">
          <div className="card" style={{ maxWidth: 480, width: '100%' }}>
            <h3 style={{ marginTop: 0 }}>{enlargedSelfie.attempt.student_name} — Selfie (Confidence: {enlargedSelfie.conf ?? '—'}%)</h3>
            <img src={enlargedSelfie.url} alt="Enlarged Selfie" style={{ width: '100%', borderRadius: 10 }} />
            <button className="btn btn-full" style={{ marginTop: 12 }} onClick={() => setEnlargedSelfie(null)}>Yopish</button>
          </div>
        </div>
      )}
    </main>
  )
}
