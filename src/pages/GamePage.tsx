import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { getSession as apiGetSession, submitGame } from '@/api/endpoints'
import { getSession as getCachedSession } from '@/utils/sessionCache'
import { SubmitAnswerItem } from '@/types/api'
import { SkillBadge, PassageBox, SectionHeader } from '@/components/GameUI'

/** Annotates questions with showPassage and showSection (true only on first q of each group) */
function groupQuestionsByPassage(questions: any[]) {
  const seenPassages = new Set<string>()
  const seenSections = new Set<string>()
  return questions.map(q => {
    const passageKey = q.passageId ?? q.passage
    const showPassage = passageKey
      ? !seenPassages.has(passageKey) && (() => { seenPassages.add(passageKey); return true })()
      : false
    const sectionKey = q.section ?? q.skill ?? ''
    const showSection = sectionKey
      ? !seenSections.has(sectionKey) && (() => { seenSections.add(sectionKey); return true })()
      : false
    return { ...q, showPassage, showSection }
  })
}

export function GamePage({ filterSkill, timeLimitMinutes }: { filterSkill?: 'listening' | 'reading', timeLimitMinutes?: number }) {
  const nav = useNavigate()
  const { sessionId = '' } = useParams()

  const cached = useMemo(() => (sessionId ? getCachedSession(sessionId) : null), [sessionId])
  const [session, setSession] = useState<any | null>(cached)
  const [loading, setLoading] = useState(false)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [result, setResult] = useState<any | null>(null)

  // Load session from API if not in cache
  useEffect(() => {
    if (!sessionId) return
    if (cached) { setSession(cached); return }
    ;(async () => {
      try {
        setErr(null)
        setLoading(true)
        setSession(await apiGetSession(sessionId))
      } catch (e: any) {
        setErr(e?.response?.data?.message || e?.message || 'Failed to load session')
        setSession(null)
      } finally {
        setLoading(false)
      }
    })()
  }, [sessionId, cached])

  // Init answers from session (resume support)
  useEffect(() => {
    if (!session) return
    // FullExam nests questions under content.quiz.questions
    const rawQs: any[] = session.content?.quiz?.questions ?? session.content?.questions ?? []
    const obj: Record<number, string> = {}
    for (const q of rawQs) obj[q.no] = ''
    if (Array.isArray(session.answers)) {
      for (const a of session.answers) {
        if (a && typeof a.no === 'number') obj[a.no] = a.answer ?? ''
      }
    }
    setAnswers(obj)
  }, [session])

  function setAnswer(no: number, val: string) {
    setAnswers(p => ({ ...p, [no]: val }))
  }

  const questions = useMemo(() => {
    // FullExam nests questions under content.quiz.questions
    let qList: any[] = session?.content?.quiz?.questions ?? session?.content?.questions ?? []
    if (filterSkill) {
      qList = qList.filter((q: any) => (q.section ?? q.skill ?? '').startsWith(filterSkill))
    }
    return groupQuestionsByPassage(qList)
  }, [session, filterSkill])

  // Timer Logic
  const [timeLeft, setTimeLeft] = useState<number | null>(null)
  
  useEffect(() => {
    if (!timeLimitMinutes || !sessionId || result || session?.finishedAtUtc) return
    const lsKey = `vstep_timer_${sessionId}_${filterSkill}`
    let startTime = parseInt(localStorage.getItem(lsKey) || '0', 10)
    if (!startTime) {
      startTime = Date.now()
      localStorage.setItem(lsKey, startTime.toString())
    }
    
    const limitMs = timeLimitMinutes * 60 * 1000
    
    const tick = () => {
      const elapsed = Date.now() - startTime
      const rem = limitMs - elapsed
      if (rem <= 0) {
        setTimeLeft(0)
        onSubmit() // auto submit
      } else {
        setTimeLeft(Math.floor(rem / 1000))
      }
    }
    
    tick()
    const timerId = setInterval(tick, 1000)
    return () => clearInterval(timerId)
  }, [timeLimitMinutes, sessionId, result, session])

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0')
    const s = (sec % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  const allAnswered = useMemo(
    () => questions.length > 0 && questions.every((q: any) => (answers[q.no] || '').trim().length > 0),
    [answers, questions]
  )

  const resultByNo = useMemo(() => {
    const m = new Map<number, any>()
    if (result?.results && Array.isArray(result.results))
      for (const r of result.results) m.set(r.no, r)
    return m
  }, [result])

  async function onSubmit() {
    if (!session) return
    setBusy(true)
    setErr(null)
    try {
      const payload: SubmitAnswerItem[] = questions.map((q: any) => ({ no: q.no, answer: answers[q.no] || '' }))
      setResult(await submitGame({ sessionId: session.sessionId, answers: payload }))
      if (filterSkill) {
        alert("Nộp bài thành công!")
        nav(`/exam/${sessionId}`)
      }
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Submit failed')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div className="container"><div className="card">Đang tải phiên chơi…</div></div>

  if (!session) return (
    <div className="container">
      <div className="card">
        <b>Không tìm thấy nội dung phiên chơi.</b>
        <p className="muted">{err || 'Phiên chơi không tồn tại hoặc bạn không có quyền truy cập.'}</p>
        <Link className="btn" to="/topics">Quay lại Topics</Link>
      </div>
    </div>
  )

  return (
    <div className="container" style={{ position: 'relative' }}>
      {/* === Floating Question Navigator === */}
      {!result && !session.finishedAtUtc && questions.length > 0 && (
        <div style={{
          position: 'fixed',
          top: 80,
          right: 16,
          zIndex: 200,
          background: 'white',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
          padding: '10px 12px',
          maxWidth: 200,
          maxHeight: 'calc(100vh - 120px)',
          overflowY: 'auto'
        }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Câu hỏi</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
            {questions.map((q: any) => {
              const answered = (answers[q.no] || '').trim().length > 0
              return (
                <button
                  key={q.no}
                  onClick={() => {
                    const el = document.getElementById(`q-anchor-${q.no}`)
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }}
                  title={`Câu ${q.no}${answered ? ' (đã chọn)' : ' (chưa chọn)'}`}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    border: answered ? '2px solid #16a34a' : '2px solid #cbd5e1',
                    background: answered ? '#dcfce7' : '#f8fafc',
                    color: answered ? '#15803d' : '#64748b',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                    padding: 0,
                  }}
                >
                  {q.no}
                </button>
              )
            })}
          </div>
          <div style={{ marginTop: 8, display: 'flex', gap: 6, fontSize: 10, color: '#94a3b8', alignItems: 'center' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#dcfce7', border: '2px solid #16a34a', display: 'inline-block' }} />
            <span>Đã chọn</span>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f8fafc', border: '2px solid #cbd5e1', display: 'inline-block', marginLeft: 6 }} />
            <span>Chưa chọn</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="h1">{session.topicName || session.topic}</h1>
        <div className="row" style={{ gap: 8 }}>
          {session.finishedAtUtc && (
            <button className="btn secondary" onClick={() => nav(`/review/${session.sessionId}`)}>Xem lại</button>
          )}
          <Link className="btn secondary" to="/topics">Đổi chủ đề</Link>
        </div>
      </div>

      {/* Error banner */}
      {err && (
        <div className="card" style={{ borderColor: '#f1c0c0', background: '#fff5f5' }}>
          <b>Lỗi:</b> {err}
        </div>
      )}

      {/* Already finished notice */}
      {session.finishedAtUtc && !result && (
        <div className="card" style={{ borderColor: '#f5e6a8', background: '#fffbe6' }}>
          <b>Phiên này đã kết thúc.</b>
          <div className="small muted">Bạn không thể nộp lại. Hãy bấm "Xem lại" để xem chi tiết.</div>
        </div>
      )}

      {/* Timer Overlay */}
      {timeLeft !== null && timeLeft >= 0 && !result && !session.finishedAtUtc && (
        <div style={{ position: 'sticky', top: 10, zIndex: 100, background: '#1e293b', color: 'white', padding: '12px 24px', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', marginBottom: 20 }}>
          <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>Thời gian còn lại ({filterSkill === 'listening' ? 'Nghe' : 'Đọc'}):</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: timeLeft < 300 ? '#ef4444' : '#10b981', fontFamily: 'monospace' }}>
            {formatTime(timeLeft)}
          </div>
        </div>
      )}

      {/* Questions */}
      {/* Progress bar */}
      {!result && !session.finishedAtUtc && questions.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#64748b', marginBottom: 4 }}>
            <span>Tiến độ</span>
            <span>{Object.values(answers).filter((a: any) => (a || '').trim()).length} / {questions.length} câu đã chọn</span>
          </div>
          <div style={{ height: 6, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${(Object.values(answers).filter((a: any) => (a || '').trim()).length / questions.length) * 100}%`,
              background: 'linear-gradient(90deg, #4f46e5, #7c3aed)',
              borderRadius: 99,
              transition: 'width 0.3s ease',
            }} />
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: 12 }}>
        <p className="muted" style={{ marginTop: 0 }}>Chọn đáp án cho từng câu</p>

        {questions.map((q: any) => {
          const r = resultByNo.get(q.no)
          const isListeningSection = (q.section ?? q.skill ?? '').startsWith('listening')
          return (
            <div key={q.no} id={`q-anchor-${q.no}`} style={{ marginBottom: 20 }}>
              {/* Section header — only shown once per section */}
              {q.showSection && <SectionHeader section={q.section ?? q.skill} />}

              {/* Skill badge */}
              <SkillBadge skill={q.section ?? q.skill} />

              {/* Passage / transcript — shown once per passage group */}
              {q.showPassage && <PassageBox skill={q.section ?? q.skill} passage={q.passage} hideTextForListening={isListeningSection && !result && !session.finishedAtUtc} />}

              {/* Question text + result badge */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                <b>{q.no}. {q.question}</b>
                {r && <span className="badge">{r.isCorrect ? '✅ Correct' : '❌ Wrong'}</span>}
              </div>

              {/* Options */}
              <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
                {q.options.map((opt: string) => (
                  <label key={opt} className="option">
                    <input
                      type="radio"
                      name={`q-${q.no}`}
                      value={opt}
                      checked={(answers[q.no] || '') === opt}
                      onChange={() => setAnswer(q.no, opt)}
                      disabled={!!result || !!session.finishedAtUtc}
                    />
                    <div>{opt}</div>
                  </label>
                ))}
              </div>
            </div>
          )
        })}

        <button
          className="btn"
          disabled={busy || !!result || !allAnswered || !!session.finishedAtUtc}
          onClick={onSubmit}
          style={{ width: '100%' }}
        >
          {busy ? 'Đang chấm…' : session.finishedAtUtc ? 'Phiên đã kết thúc' : result ? 'Đã nộp bài' : 'Nộp bài'}
        </button>

        {!allAnswered && !result && !session.finishedAtUtc && (
          <p className="small">Bạn cần chọn đáp án cho tất cả câu trước khi nộp.</p>
        )}
      </div>

      {/* Score summary */}
      {result && (
        <div className="card" style={{ marginBottom: 12 }}>
          <div className="kpi">
            <div className="card">
              <div className="small">Total score</div>
              <div style={{ fontSize: 26, fontWeight: 800 }}>{result.totalScore}</div>
            </div>
          </div>
          <div className="hr" />
          <b>Kết quả theo câu:</b>
          <div style={{ marginTop: 8 }}>
            {result.results.map((r: any) => (
              <div key={r.no} className="card" style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <b>Câu {r.no}</b>
                  <span className="badge">{r.isCorrect ? '✅ Correct' : '❌ Wrong'}</span>
                </div>
                {!r.isCorrect && <div className="muted">{r.explanation}</div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
