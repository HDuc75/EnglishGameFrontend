import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getSession as apiGetSession, submitSpeaking } from '@/api/endpoints'
import { getSession as getCachedSession } from '@/utils/sessionCache'
import { SpeakingFeedback } from '@/types/api'
import './speaking-page.css'

/* ─── Web Speech API types ─────────────────────────────────────── */
declare global {
  interface Window {
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}

interface PartState {
  transcript: string
  done: boolean
}

const PART_LABELS: Record<string, string> = {
  part1: 'Part 1 – Social Interaction',
  part2: 'Part 2 – Choice & Reason',
  part3: 'Part 3 – Topic Discussion',
}

const PART_BADGES: Record<string, string> = {
  part1: 'part1',
  part2: 'part2',
  part3: 'part3',
}

export function SpeakingPage({ timeLimitMinutes }: { timeLimitMinutes?: number }) {
  const { sessionId = '' } = useParams()
  const nav = useNavigate()

  const cached = useMemo(() => (sessionId ? getCachedSession(sessionId) : null), [sessionId])
  const [session, setSession] = useState<any | null>(cached)
  const [loading, setLoading] = useState(!cached)
  const [err, setErr] = useState<string | null>(null)

  const [parts, setParts] = useState<Record<string, PartState>>({
    part1: { transcript: '', done: false },
    part2: { transcript: '', done: false },
    part3: { transcript: '', done: false },
  })

  const [recording, setRecording] = useState<string | null>(null) // which part is recording
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<SpeakingFeedback[] | null>(null)
  const [prepTime, setPrepTime] = useState<number | null>(null) // part3 prep countdown

  const recognitionRef = useRef<any>(null)

  // Timer
  const [timeLeft, setTimeLeft] = useState<number | null>(null)

  useEffect(() => {
    if (!sessionId) return
    if (cached) { setSession(cached); setLoading(false); return }
    ;(async () => {
      try {
        setLoading(true)
        setSession(await apiGetSession(sessionId))
      } catch (e: any) {
        setErr(e?.response?.data?.message || e?.message || 'Không tải được phiên thi')
      } finally {
        setLoading(false)
      }
    })()
  }, [sessionId, cached])

  useEffect(() => {
    if (!timeLimitMinutes || !sessionId || result) return
    const lsKey = `vstep_timer_${sessionId}_speaking`
    let startTime = parseInt(localStorage.getItem(lsKey) || '0', 10)
    if (!startTime) {
      startTime = Date.now()
      localStorage.setItem(lsKey, startTime.toString())
    }
    const limitMs = timeLimitMinutes * 60 * 1000
    const tick = () => {
      const rem = limitMs - (Date.now() - startTime)
      if (rem <= 0) { setTimeLeft(0); handleAutoSubmit() }
      else setTimeLeft(Math.floor(rem / 1000))
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [timeLimitMinutes, sessionId, result])

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0')
    const s = (sec % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  /* ── Speaking content from session ───────────────────────────── */
  const speakingContent = useMemo(() => {
    if (!session) return null
    return session.content?.speaking ?? session.content ?? null
  }, [session])

  /* ── Web Speech API recording ────────────────────────────────── */
  function startRecording(partId: string) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      // Fallback: text input mode
      const text = prompt(`Trình duyệt không hỗ trợ micro.\nNhập bài nói của bạn cho ${partId}:`)
      if (text) {
        setParts(p => ({ ...p, [partId]: { transcript: text, done: false } }))
      }
      return
    }

    const rec = new SR()
    recognitionRef.current = rec
    rec.lang = 'en-US'
    rec.continuous = true
    rec.interimResults = true

    let interim = ''
    let final = ''

    rec.onresult = (event: any) => {
      interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript + ' '
        } else {
          interim += event.results[i][0].transcript
        }
      }
      setParts(p => ({ ...p, [partId]: { transcript: (final + interim).trim(), done: false } }))
    }

    rec.onerror = () => stopRecording(partId)
    rec.onend = () => setRecording(null)

    rec.start()
    setRecording(partId)
  }

  function stopRecording(partId: string) {
    recognitionRef.current?.stop()
    setRecording(null)
    setParts(p => ({ ...p, [partId]: { ...p[partId], done: true } }))
  }

  function markDone(partId: string) {
    setParts(p => ({ ...p, [partId]: { ...p[partId], done: true } }))
  }

  function startPart3Prep() {
    setPrepTime(30)
    const id = setInterval(() => {
      setPrepTime(prev => {
        if (prev === null || prev <= 1) {
          clearInterval(id)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  /* ── Submit ────────────────────────────────────────────────────── */
  async function handleSubmit() {
    if (!session) return
    setBusy(true)
    setErr(null)
    try {
      const answers = Object.entries(parts).map(([partId, s]) => ({
        partId,
        transcript: s.transcript || '(No response recorded)',
      }))
      const res = await submitSpeaking({ sessionId: session.sessionId, answers })
      setResult(res.feedbacks)
      localStorage.setItem(`vstep_speaking_submitted_${sessionId}`, 'true')
      setTimeout(() => {
        if (timeLimitMinutes) nav(`/exam/${sessionId}`)
      }, 3000)
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Submit failed')
    } finally {
      setBusy(false)
    }
  }

  function handleAutoSubmit() {
    if (!busy && !result) handleSubmit()
  }

  const allDone = Object.values(parts).every(p => p.done || p.transcript.length > 0)

  if (loading) return <div className="speaking-page"><div className="card">Đang tải phiên nói...</div></div>
  if (err && !session) return <div className="speaking-page"><div className="card" style={{ color: '#ef4444' }}>{err}</div></div>
  if (!speakingContent) return <div className="speaking-page"><div className="card">Không tìm thấy nội dung thi nói.</div></div>

  const { part1, part2, part3 } = speakingContent

  /* ── Render ─────────────────────────────────────────────────────── */
  return (
    <div className="speaking-page">
      {/* Header */}
      <div className="speaking-header">
        <h1>🎤 VSTEP Speaking – {session?.topicName || session?.topic || 'Exam'}</h1>
        {timeLimitMinutes && (
          <button className="btn secondary" onClick={() => nav(`/exam/${sessionId}`)}>← Bảng điều khiển</button>
        )}
      </div>

      {/* Timer */}
      {timeLeft !== null && !result && (
        <div className="speaking-timer-bar">
          <span className="speaking-timer-label">⏱ Thời gian còn lại (Nói):</span>
          <span className="speaking-timer-value" style={{ color: timeLeft < 120 ? '#ef4444' : '#10b981' }}>
            {formatTime(timeLeft)}
          </span>
        </div>
      )}

      {err && (
        <div className="card" style={{ borderColor: '#f1c0c0', background: '#fff5f5', marginBottom: 16 }}>
          <b>Lỗi:</b> {err}
        </div>
      )}

      {/* ── Results view ─────────────────────────────────────────── */}
      {result ? (
        <div>
          <div className="card" style={{ textAlign: 'center', marginBottom: 24, background: 'linear-gradient(135deg,#f0fdf4,#dcfce7)', borderColor: '#22c55e' }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>🎉</div>
            <h2 style={{ margin: 0, color: '#15803d' }}>Nộp bài Nói thành công!</h2>
            <p style={{ color: '#64748b', marginBottom: 0 }}>AI đang phân tích bài nói của bạn...</p>
          </div>

          {result.map(fb => (
            <div key={fb.partId} className="speaking-feedback-card">
              <div className="part-header">
                <span className={`part-badge ${PART_BADGES[fb.partId]}`}>{fb.partId.toUpperCase()}</span>
                <h3 className="part-title" style={{ margin: 0 }}>{PART_LABELS[fb.partId]}</h3>
              </div>

              <div className="feedback-score-circle">
                <span className="feedback-score-value">{fb.score}</span>
                <span className="feedback-score-label">/ 10</span>
              </div>

              <div className="feedback-grid">
                <div className="feedback-item">
                  <b>🗣 Pronunciation</b>{fb.pronunciationFeedback}
                </div>
                <div className="feedback-item" style={{ borderColor: '#22c55e' }}>
                  <b>🌊 Fluency</b>{fb.fluencyFeedback}
                </div>
                <div className="feedback-item" style={{ borderColor: '#f59e0b' }}>
                  <b>💡 Content</b>{fb.contentFeedback}
                </div>
                <div className="feedback-item" style={{ borderColor: '#10b981', background: '#f0fdf4' }}>
                  <b>💬 Overall Comment</b>"{fb.overallComment}"
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* ── Exam view ──────────────────────────────────────────── */
        <>
          {/* PART 1 */}
          {part1 && (
            <div className={`speaking-part-card ${parts.part1.done ? 'done' : recording === 'part1' ? 'active' : ''}`}>
              <div className="part-header">
                <span className="part-badge part1">Part 1</span>
                <h2 className="part-title">Social Interaction</h2>
                {parts.part1.done && <span className="part-done-badge">✔ Đã ghi</span>}
              </div>
              <p style={{ color: '#64748b', fontSize: 13, marginBottom: 12 }}>
                Trả lời các câu hỏi về chủ đề xã hội. Nói tự nhiên, rõ ràng.
              </p>
              {Array.isArray(part1) && part1.map((theme: any, i: number) => (
                <div key={i} className="speaking-prompt-box" style={{ marginBottom: 8 }}>
                  <div className="prompt-label">Chủ đề: {theme.theme}</div>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {theme.questions?.map((q: string, j: number) => (
                      <li key={j} style={{ marginBottom: 4 }}>{q}</li>
                    ))}
                  </ul>
                </div>
              ))}
              <RecordSection
                partId="part1"
                state={parts.part1}
                isRecording={recording === 'part1'}
                onStart={() => startRecording('part1')}
                onStop={() => stopRecording('part1')}
                onMarkDone={() => markDone('part1')}
              />
            </div>
          )}

          {/* PART 2 */}
          {part2 && (
            <div className={`speaking-part-card ${parts.part2.done ? 'done' : recording === 'part2' ? 'active' : ''}`}>
              <div className="part-header">
                <span className="part-badge part2">Part 2</span>
                <h2 className="part-title">Choice & Reasoning</h2>
                {parts.part2.done && <span className="part-done-badge">✔ Đã ghi</span>}
              </div>
              <div className="speaking-prompt-box">
                <div className="prompt-label">Tình huống:</div>
                {part2.situation}
              </div>
              {part2.options && (
                <div className="speaking-options">
                  {part2.options.map((opt: string, i: number) => (
                    <span key={i} className="speaking-option-pill">
                      {String.fromCharCode(65 + i)}. {opt}
                    </span>
                  ))}
                </div>
              )}
              <div className="speaking-prompt-box" style={{ background: '#eff6ff', borderColor: '#bfdbfe' }}>
                <div className="prompt-label">❓ Câu hỏi:</div>
                {part2.question}
              </div>
              <RecordSection
                partId="part2"
                state={parts.part2}
                isRecording={recording === 'part2'}
                onStart={() => startRecording('part2')}
                onStop={() => stopRecording('part2')}
                onMarkDone={() => markDone('part2')}
              />
            </div>
          )}

          {/* PART 3 */}
          {part3 && (
            <div className={`speaking-part-card ${parts.part3.done ? 'done' : recording === 'part3' ? 'active' : ''}`}>
              <div className="part-header">
                <span className="part-badge part3">Part 3</span>
                <h2 className="part-title">Topic Discussion</h2>
                {parts.part3.done && <span className="part-done-badge">✔ Đã ghi</span>}
              </div>
              <div className="speaking-prompt-box">
                <div className="prompt-label">📌 Chủ đề thảo luận:</div>
                <b>{part3.topic}</b>
              </div>
              {part3.bulletPoints && (
                <div className="speaking-prompt-box" style={{ background: '#faf5ff', borderColor: '#e9d5ff' }}>
                  <div className="prompt-label">💡 Gợi ý ý tưởng:</div>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {part3.bulletPoints.map((bp: string, i: number) => (
                      <li key={i}>{bp}</li>
                    ))}
                  </ul>
                </div>
              )}
              {part3.followUpQuestions && part3.followUpQuestions.map((q: string, i: number) => (
                <div key={i} className="speaking-prompt-box" style={{ background: '#fff7ed', borderColor: '#fed7aa' }}>
                  <div className="prompt-label">❓ Follow-up:</div>
                  {q}
                </div>
              ))}
              {prepTime === null && !parts.part3.transcript && (
                <button
                  className="btn"
                  style={{ marginBottom: 12, background: '#fbbf24', color: '#1e293b' }}
                  onClick={startPart3Prep}
                >
                  ⏳ Bắt đầu 30 giây Chuẩn Bị
                </button>
              )}
              {prepTime !== null && prepTime > 0 && (
                <div className="prep-timer">
                  <span>Thời gian chuẩn bị:</span>
                  <span className="prep-timer-value">{prepTime}s</span>
                </div>
              )}
              <RecordSection
                partId="part3"
                state={parts.part3}
                isRecording={recording === 'part3'}
                onStart={() => startRecording('part3')}
                onStop={() => stopRecording('part3')}
                onMarkDone={() => markDone('part3')}
                disabled={prepTime !== null && prepTime > 0}
              />
            </div>
          )}

          {/* Submit button */}
          <button
            className="speaking-submit-btn"
            disabled={busy || !allDone}
            onClick={handleSubmit}
          >
            {busy
              ? '⏳ AI đang chấm bài (1-2 phút)...'
              : allDone
              ? '📤 Nộp Bài Nói'
              : 'Hãy ghi âm đủ cả 3 phần trước khi nộp'}
          </button>
          {!allDone && (
            <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: 13, marginTop: 8 }}>
              Bạn cần bấm 🎤 ghi âm và bấm ✅ xác nhận hoàn thành cho mỗi phần.
            </p>
          )}
        </>
      )}
    </div>
  )
}

/* ─── RecordSection sub-component ─────────────────────────────────── */
function RecordSection({
  partId, state, isRecording, onStart, onStop, onMarkDone, disabled = false
}: {
  partId: string
  state: PartState
  isRecording: boolean
  onStart: () => void
  onStop: () => void
  onMarkDone: () => void
  disabled?: boolean
}) {
  return (
    <div className="speaking-record-section">
      <button
        className={`mic-button ${isRecording ? 'recording' : state.done ? 'processing' : 'idle'}`}
        onClick={isRecording ? onStop : onStart}
        disabled={state.done || disabled}
        title={isRecording ? 'Bấm để dừng' : 'Bấm để ghi âm'}
      >
        {isRecording ? '⏹' : state.done ? '✅' : '🎤'}
      </button>

      <div className="mic-status-text">
        {state.done
          ? 'Đã xác nhận xong'
          : isRecording
          ? '🔴 Đang ghi âm... (Bấm ⏹ để dừng)'
          : disabled
          ? 'Chờ hết thời gian chuẩn bị...'
          : 'Bấm 🎤 để bắt đầu ghi âm'}
      </div>

      <div className="speaking-transcript-box" style={{ width: '100%' }}>
        {state.transcript
          ? state.transcript
          : <span className="transcript-placeholder">Transcript sẽ hiện ở đây khi bạn ghi âm...</span>
        }
      </div>

      {state.transcript && !state.done && (
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn secondary" onClick={onStart} disabled={isRecording}>
            🔄 Ghi lại
          </button>
          <button className="btn" onClick={onMarkDone} style={{ background: '#22c55e' }}>
            ✅ Xác nhận xong Part {partId.replace('part', '')}
          </button>
        </div>
      )}
    </div>
  )
}
