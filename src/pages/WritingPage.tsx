import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { getSession as apiGetSession, submitWriting } from '@/api/endpoints'
import { getSession as getCachedSession } from '@/utils/sessionCache'
import { SubmitWritingItem, WritingFeedback } from '@/types/api'

export function WritingPage({ timeLimitMinutes }: { timeLimitMinutes?: number }) {
  const nav = useNavigate()
  const { sessionId = '' } = useParams()

  const cached = useMemo(() => (sessionId ? getCachedSession(sessionId) : null), [sessionId])
  const [session, setSession] = useState<any | null>(cached)
  const [loading, setLoading] = useState(false)
  
  const [answers, setAnswers] = useState<Record<string, string>>({ task1: '', task2: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [result, setResult] = useState<any | null>(null)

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

  useEffect(() => {
    if (!session) return
    const obj: Record<string, string> = { task1: '', task2: '' }
    if (Array.isArray(session.answers)) {
      for (const a of session.answers) {
        if (a && a.no === 1) obj.task1 = a.answer ?? ''
        if (a && a.no === 2) obj.task2 = a.answer ?? ''
      }
    }
    setAnswers(obj)
  }, [session])

  function setAnswer(taskId: 'task1' | 'task2', val: string) {
    setAnswers(p => ({ ...p, [taskId]: val }))
  }

  function wordCount(text: string) {
    return text.trim().split(/\s+/).filter(w => w.length > 0).length
  }

  const t1Words = wordCount(answers.task1)
  const t2Words = wordCount(answers.task2)

  // FullExam nests writing under content.writing; standalone mode has it at content root
  const content = session?.content?.writing ?? session?.content

  const allAnswered = t1Words > 0 && t2Words > 0

  // Timer Logic
  const [timeLeft, setTimeLeft] = useState<number | null>(null)
  
  useEffect(() => {
    if (!timeLimitMinutes || !sessionId || result || session?.finishedAtUtc) return
    const lsKey = `vstep_timer_${sessionId}_writing`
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

  async function onSubmit() {
    if (!session) return
    setBusy(true)
    setErr(null)
    try {
      const payload: SubmitWritingItem[] = [
        { taskId: 'task1', content: answers.task1 },
        { taskId: 'task2', content: answers.task2 }
      ]
      setResult(await submitWriting({ sessionId: session.sessionId, answers: payload }))
      if (timeLimitMinutes) {
        // Mark writing as submitted in localStorage so DashboardPage can lock it immediately
        localStorage.setItem(`vstep_writing_submitted_${sessionId}`, 'true')
        alert("Nộp bài Viết thành công!")
        nav(`/exam/${sessionId}`)
      }
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Submit failed')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div className="eg-page"><div className="eg-card">Đang tải phiên thi viết…</div></div>

  if (!session || !content || (content.type && content.type !== 'writing_prompt')) return (
    <div className="eg-page">
      <div className="eg-card">
        <b>Không tìm thấy nội dung thi viết.</b>
        <p className="eg-muted">{err || 'Phiên chưa được tạo đúng hoặc bạn không có quyền.'}</p>
        <div style={{ background: '#f8fafc', padding: 10, fontSize: 11, color: 'red', overflow: 'auto', maxHeight: 200 }}>
          DEBUG: {JSON.stringify(session, null, 2)}
        </div>
        <Link className="eg-btn" style={{marginTop: 15}} to="/topics">Quay lại Topics</Link>
      </div>
    </div>
  )

  const { task1, task2 } = content

  return (
    <div className="eg-page">
      <div className="eg-topics-header" style={{ marginBottom: 20 }}>
        <div>
          <h1 className="eg-h1">VSTEP Writing - {session.topicName || session.topic}</h1>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {session.finishedAtUtc && (
            <button className="eg-btn secondary" onClick={() => nav(`/review/${session.sessionId}`)}>Xem lại</button>
          )}
          <Link className="eg-btn secondary" to="/topics">Đổi chủ đề</Link>
        </div>
      </div>

      {err && (
        <div className="eg-card" style={{ borderColor: '#f1c0c0', background: '#fff5f5', marginBottom: 20 }}>
          <b>Lỗi:</b> {err}
        </div>
      )}

      {session.finishedAtUtc && !result && (
        <div className="eg-card" style={{ borderColor: '#f5e6a8', background: '#fffbe6', marginBottom: 20 }}>
          <b>Phiên này đã kết thúc.</b>
          <div className="eg-muted" style={{ fontSize: 13 }}>Bạn không thể nộp lại. Hãy bấm "Xem lại" để xem chi tiết chấm điểm.</div>
        </div>
      )}

      {/* Timer Overlay */}
      {timeLeft !== null && timeLeft >= 0 && !result && !session.finishedAtUtc && (
        <div style={{ position: 'sticky', top: 10, zIndex: 100, background: '#1e293b', color: 'white', padding: '12px 24px', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', marginBottom: 20 }}>
          <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>Thời gian còn lại (Viết):</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: timeLeft < 300 ? '#ef4444' : '#10b981', fontFamily: 'monospace' }}>
            {formatTime(timeLeft)}
          </div>
        </div>
      )}

      {/* Task 1 */}
      {task1 && (
        <div className="eg-card" style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>{task1.title || 'Task 1: Email/Letter'}</h2>
          <div style={{ whiteSpace: 'pre-wrap', background: '#f8fafc', padding: 15, borderRadius: 8, fontSize: 15, color: '#334155', marginBottom: 15, border: '1px solid #e2e8f0' }}>
            {task1.prompt}
          </div>
          
          <textarea 
            className="eg-input" 
            style={{ width: '100%', minHeight: 250, resize: 'vertical', fontFamily: 'inherit', padding: 12 }}
            placeholder={`Type your answer here... (Minimum ${task1.minWords || 120} words)`}
            value={answers.task1}
            onChange={e => setAnswer('task1', e.target.value)}
            disabled={!!result || !!session.finishedAtUtc}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8, fontSize: 13, color: t1Words < (task1.minWords || 120) ? '#ef4444' : '#10b981', fontWeight: 600 }}>
            Words: {t1Words} / {task1.minWords || 120}
          </div>
        </div>
      )}

      {/* Task 2 */}
      {task2 && (
        <div className="eg-card" style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>{task2.title || 'Task 2: Essay'}</h2>
          <div style={{ whiteSpace: 'pre-wrap', background: '#f8fafc', padding: 15, borderRadius: 8, fontSize: 15, color: '#334155', marginBottom: 15, border: '1px solid #e2e8f0' }}>
            {task2.prompt}
          </div>
          
          <textarea 
            className="eg-input" 
            style={{ width: '100%', minHeight: 350, resize: 'vertical', fontFamily: 'inherit', padding: 12 }}
            placeholder={`Type your answer here... (Minimum ${task2.minWords || 250} words)`}
            value={answers.task2}
            onChange={e => setAnswer('task2', e.target.value)}
            disabled={!!result || !!session.finishedAtUtc}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8, fontSize: 13, color: t2Words < (task2.minWords || 250) ? '#ef4444' : '#10b981', fontWeight: 600 }}>
            Words: {t2Words} / {task2.minWords || 250}
          </div>
        </div>
      )}

      <button
        className="eg-btn eg-btn-full"
        style={{ padding: '12px', fontSize: 16 }}
        disabled={busy || !!result || !allAnswered || !!session.finishedAtUtc}
        onClick={onSubmit}
      >
        {busy ? '⏳ AI Đang chấm bài (Có thể mất 1-2 phút)…' : session.finishedAtUtc ? 'Phiên đã kết thúc' : result ? 'Đã nộp bài' : 'Nộp bài (Submit)'}
      </button>
      
      {!allAnswered && !result && !session.finishedAtUtc && (
        <p className="eg-muted" style={{ textAlign: 'center', marginTop: 10, fontSize: 13 }}>
          Bạn cần viết ít nhất 1 từ cho cả 2 Task trước khi nộp.
        </p>
      )}

      {/* Result Display */}
      {result && (
        <div className="eg-card" style={{ marginTop: 24 }}>
          <h2 style={{ fontSize: 22, textAlign: 'center', marginBottom: 20 }}>Kết Quả AI Chấm Điểm</h2>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
            <div style={{ background: '#f8fafc', border: '2px solid #e2e8f0', borderRadius: '50%', width: 100, height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
              <span style={{ fontSize: 32, fontWeight: 800, color: '#4f46e5' }}>{result.totalScore}</span>
              <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>/ 100</span>
            </div>
          </div>
          
          {result.feedbacks.map((fb: WritingFeedback, i: number) => (
            <div key={fb.taskId} style={{ marginBottom: i === 0 ? 30 : 0 }}>
              <h3 style={{ fontSize: 18, color: '#334155', borderBottom: '2px solid #e2e8f0', paddingBottom: 8, marginBottom: 12 }}>
                {fb.taskId === 'task1' ? 'Task 1: Email/Letter' : 'Task 2: Essay'} (Score: <span style={{color: '#4f46e5'}}>{fb.score}/10</span>)
              </h3>
              
              <div style={{ display: 'grid', gap: 12, fontSize: 14 }}>
                <div style={{ background: '#f0fdf4', padding: 12, borderRadius: 8, borderLeft: '4px solid #22c55e' }}>
                  <strong style={{ color: '#166534', display: 'block', marginBottom: 4 }}>Task Fulfillment</strong>
                  <div style={{ whiteSpace: 'pre-wrap', color: '#14532d' }}>{fb.taskFulfillmentFeedback || 'N/A'}</div>
                </div>

                <div style={{ background: '#fffbeb', padding: 12, borderRadius: 8, borderLeft: '4px solid #f59e0b' }}>
                  <strong style={{ color: '#b45309', display: 'block', marginBottom: 4 }}>Coherence & Flow</strong>
                  <div style={{ whiteSpace: 'pre-wrap', color: '#78350f' }}>{fb.coherenceFeedback || 'N/A'}</div>
                </div>

                <div style={{ background: '#eff6ff', padding: 12, borderRadius: 8, borderLeft: '4px solid #3b82f6' }}>
                  <strong style={{ color: '#1d4ed8', display: 'block', marginBottom: 4 }}>Vocabulary</strong>
                  <div style={{ whiteSpace: 'pre-wrap', color: '#1e3a8a' }}>{fb.vocabularyFeedback || 'N/A'}</div>
                </div>

                <div style={{ background: '#fef2f2', padding: 12, borderRadius: 8, borderLeft: '4px solid #ef4444' }}>
                  <strong style={{ color: '#b91c1c', display: 'block', marginBottom: 4 }}>Grammar</strong>
                  <div style={{ whiteSpace: 'pre-wrap', color: '#7f1d1d' }}>{fb.grammarFeedback || 'N/A'}</div>
                </div>

                <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', marginTop: 8 }}>
                  <strong style={{ color: '#334155', display: 'block', marginBottom: 4 }}>💬 Overall Comment</strong>
                  <div style={{ whiteSpace: 'pre-wrap', color: '#475569', fontStyle: 'italic' }}>"{fb.overallComment || 'N/A'}"</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
