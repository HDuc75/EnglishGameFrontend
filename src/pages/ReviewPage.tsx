import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getReview } from '@/api/endpoints'
import { SkillBadge, PassageBox } from '@/components/GameUI'

function groupQuestionsByPassage(questions: any[]) {
  const seen = new Set<string>()
  return questions.map(q => ({
    ...q,
    showPassage: q.passage
      ? !seen.has(q.passage) && (() => { seen.add(q.passage); return true })()
      : false,
  }))
}

function WritingReviewView({ data, nav, err, isEmbedded = false }: { data: any, nav: any, err: any, isEmbedded?: boolean }) {
  const writingContent = data.mode === 3 ? data.content?.writing : data.content
  if (!writingContent) return null
  const { task1, task2 } = writingContent
  
  return (
    <div className="container">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 className="h1">Review Writing: {data.topic}</h1>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn secondary" onClick={() => nav('/history')}>Back</button>
          <Link className="btn secondary" to="/topics">Topics</Link>
        </div>
      </div>

      {!isEmbedded && err && (
        <div className="card" style={{ borderColor: '#f1c0c0', background: '#fff5f5', marginBottom: 20 }}>
          <b>Lỗi:</b> {err}
        </div>
      )}

      {/* Tách phần header nếu không bị nhúng */}
      {!isEmbedded && (
        <div className="card" style={{ marginBottom: 24, textAlign: 'center' }}>
          <h2 style={{ fontSize: 22, marginBottom: 20 }}>Kết Quả AI Chấm Điểm (Writing)</h2>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
            <div style={{ background: '#f8fafc', border: '2px solid #e2e8f0', borderRadius: '50%', width: 100, height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
              <span style={{ fontSize: 32, fontWeight: 800, color: '#4f46e5' }}>{data.attempts?.filter((a: any) => a.no === 1001 || a.no === 1002 || a.no === 1 || a.no === 2).reduce((s: number, a: any) => s + a.score, 0)}</span>
              <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>/ 20</span>
            </div>
          </div>
        </div>
      )}

      {data.feedbacks?.map((f: any, i: number) => {
        const parsedFeedback = typeof f.explanation === 'string' ? JSON.parse(f.explanation) : f.explanation
        const taskDef = f.taskId === 'task1' ? task1 : task2

        return (
          <div key={f.taskId} className="card" style={{ marginBottom: 20 }}>
            <h3 style={{ fontSize: 18, color: '#334155', borderBottom: '2px solid #e2e8f0', paddingBottom: 8, marginBottom: 12 }}>
              {f.taskId === 'task1' ? 'Task 1: Email/Letter' : 'Task 2: Essay'} (Score: <span style={{color: '#4f46e5'}}>{f.score}/10</span>)
            </h3>
            
            {taskDef && (
              <div style={{ whiteSpace: 'pre-wrap', background: '#f8fafc', padding: 12, borderRadius: 8, fontSize: 13, color: '#64748b', marginBottom: 15, border: '1px solid #e2e8f0' }}>
                <b>Prompt:</b> {taskDef.prompt || '(Không có đề bài)'}
              </div>
            )}

            <div style={{ marginBottom: 15 }}>
              <b>Your Submission:</b>
              <div style={{ whiteSpace: 'pre-wrap', background: '#f1f5f9', padding: 12, borderRadius: 8, fontSize: 14, color: '#334155', marginTop: 4, borderLeft: '4px solid #cbd5e1' }}>
                {f.userAnswer || '(Không có nội dung)'}
              </div>
            </div>
            
            <div style={{ display: 'grid', gap: 12, fontSize: 14 }}>
              <div style={{ background: '#f0fdf4', padding: 12, borderRadius: 8, borderLeft: '4px solid #22c55e' }}>
                <strong style={{ color: '#166534', display: 'block', marginBottom: 4 }}>Task Fulfillment</strong>
                <div style={{ whiteSpace: 'pre-wrap', color: '#14532d' }}>{parsedFeedback?.taskFulfillmentFeedback || 'N/A'}</div>
              </div>

              <div style={{ background: '#fffbeb', padding: 12, borderRadius: 8, borderLeft: '4px solid #f59e0b' }}>
                <strong style={{ color: '#b45309', display: 'block', marginBottom: 4 }}>Coherence & Flow</strong>
                <div style={{ whiteSpace: 'pre-wrap', color: '#78350f' }}>{parsedFeedback?.coherenceFeedback || 'N/A'}</div>
              </div>

              <div style={{ background: '#eff6ff', padding: 12, borderRadius: 8, borderLeft: '4px solid #3b82f6' }}>
                <strong style={{ color: '#1d4ed8', display: 'block', marginBottom: 4 }}>Vocabulary</strong>
                <div style={{ whiteSpace: 'pre-wrap', color: '#1e3a8a' }}>{parsedFeedback?.vocabularyFeedback || 'N/A'}</div>
              </div>

              <div style={{ background: '#fef2f2', padding: 12, borderRadius: 8, borderLeft: '4px solid #ef4444' }}>
                <strong style={{ color: '#b91c1c', display: 'block', marginBottom: 4 }}>Grammar</strong>
                <div style={{ whiteSpace: 'pre-wrap', color: '#7f1d1d' }}>{parsedFeedback?.grammarFeedback || 'N/A'}</div>
              </div>

              <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', marginTop: 8 }}>
                <strong style={{ color: '#334155', display: 'block', marginBottom: 4 }}>💬 Overall Comment</strong>
                <div style={{ whiteSpace: 'pre-wrap', color: '#475569', fontStyle: 'italic' }}>"{parsedFeedback?.overallComment || 'N/A'}"</div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

type ReviewData = {
  sessionId: string
  topic: string
  level: number
  mode: number
  totalScore: number
  startedAtUtc: string
  finishedAtUtc: string | null

  content: {
    type: string
    level: string
    topic: string
    questions?: Array<{
      no: number
      skill?: string | null
      passage?: string | null
      format?: string
      question: string
      options: string[]
    }>
    quiz?: {
      questions: Array<any>
    }
    writing?: any
  }

  attempts: Array<{
    no: number
    userAnswer: string
    isCorrect: boolean
    score: number
    explanation: string
  }>

  correctAnswers: Record<number, string>
}

export function ReviewPage() {
  const nav = useNavigate()
  const { sessionId = '' } = useParams()

  const [data, setData] = useState<ReviewData | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!sessionId) return
    ;(async () => {
      try {
        setErr(null)
        setLoading(true)
        const res = await getReview(sessionId)
        setData(res)
      } catch (e: any) {
        setErr(e?.response?.data?.message || e?.message || 'Failed to load review')
        setData(null)
      } finally {
        setLoading(false)
      }
    })()
  }, [sessionId])

  const attemptMap = useMemo(() => {
    const m = new Map<number, ReviewData['attempts'][number]>()
    if (data?.attempts) for (const a of data.attempts) m.set(a.no, a)
    return m
  }, [data])

  if (loading) {
    return (
      <div className="container">
        <div className="card">Đang tải review…</div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="container">
        <div className="card">
          <b>Không tải được review.</b>
          {err ? <p className="muted">{err}</p> : null}
          <div className="row" style={{ gap: 8 }}>
            <Link className="btn" to="/history">
              Quay lại Lịch sử
            </Link>
            <Link className="btn secondary" to="/topics">
              Topics
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const questionsWithPassages = useMemo(() => {
    let qList = data?.content?.questions;
    if (data?.mode === 3 && data?.content?.quiz?.questions) {
      qList = data.content.quiz.questions;
    }
    if (!qList) return [];
    return groupQuestionsByPassage(qList);
  }, [data])

  if (data.mode === 2) {
    return <WritingReviewView data={data} nav={nav} err={err} />
  }

  // Pre-filter out writing attempts from quiz view
  const quizAttempts = Array.from(attemptMap.values()).filter(a => a.no < 1000);
  const writingAttempts = Array.from(attemptMap.values()).filter(a => a.no >= 1000);

  return (
    <div className="container">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="h1">Review: {data.topic}</h1>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn secondary" onClick={() => nav('/history')}>
            Back
          </button>
          <Link className="btn secondary" to="/topics">
            Topics
          </Link>
        </div>
      </div>

      {err && (
        <div className="card" style={{ borderColor: '#f1c0c0', background: '#fff5f5' }}>
          <b>Lỗi:</b> {err}
        </div>
      )}

      <div className="card" style={{ marginBottom: 12 }}>
        <b>Chi tiết giải thích:</b>

        <div style={{ marginTop: 12 }}>
          {questionsWithPassages.map((q: any) => {
            const a = attemptMap.get(q.no)
            const chosen = (a?.userAnswer ?? '').trim()
            const isCorrect = a?.isCorrect ?? false
            const explanation = a?.explanation ?? '—'
            const correctAnswer = (data.correctAnswers?.[q.no] ?? '').trim()

            // ✅ sai hoặc chưa trả lời
            const showWrongInfo = !a || !isCorrect

            return (
              <div key={q.no} style={{ marginBottom: 20 }}>
                {/* Dùng component UI chia sẻ */}
                <SkillBadge skill={q.skill} />

                {/* Chỉ hiện Passage 1 lần cho mỗi đoạn */}
                {q.showPassage && <PassageBox skill={q.skill} passage={q.passage} />}

                {/* Question text + result badge */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                  <b>Câu {q.no}: {q.question}</b>
                  <span className="badge">{isCorrect ? '✅ Correct' : '❌ Wrong'}</span>
                </div>

                <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
                  {q.options.map((opt: string) => {
                    const optTrim = (opt ?? '').trim()
                    const checked = chosen !== '' && chosen === optTrim

                    // ✅ highlight đáp án đúng khi sai
                    const isCorrectOpt =
                      showWrongInfo &&
                      correctAnswer !== '' &&
                      optTrim.toLowerCase() === correctAnswer.toLowerCase()

                    return (
                      <label
                        key={opt}
                        className="option"
                        style={{
                          opacity: 0.95,
                          border: isCorrectOpt ? '1px solid rgba(34,197,94,0.7)' : undefined,
                          background: isCorrectOpt ? 'rgba(34,197,94,0.08)' : undefined,
                          cursor: 'default'
                        }}
                      >
                        <input type="radio" checked={checked} readOnly />
                        <div>
                          {opt}
                          {checked ? <span className="small muted"> (bạn chọn)</span> : null}
                          {isCorrectOpt ? <span className="small muted"> (đáp án đúng)</span> : null}
                        </div>
                      </label>
                    )
                  })}
                </div>

                {/* ✅ Chỉ hiện khi sai/chưa trả lời */}
                {showWrongInfo ? (
                  <div style={{ marginTop: 10, padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    {correctAnswer ? (
                      <div style={{ marginBottom: 6 }}>
                        <b>Đáp án đúng:</b> <span style={{ color: '#16a34a', fontWeight: 600 }}>{correctAnswer}</span>
                      </div>
                    ) : null}
                    <div className="muted">
                      <b>Giải thích:</b> {explanation}
                    </div>
                  </div>
                ) : null}
                <div className="hr" style={{ margin: '20px 0' }} />
              </div>
            )
          })}
        </div>
      </div>

      {/* Writing Section Embedded */}
      {data.mode === 3 && writingAttempts.length > 0 && (
        <div style={{ marginTop: 40 }}>
          <h2 className="h2" style={{ marginBottom: 20 }}>Phần 3: Kỹ năng Viết (Writing)</h2>
          <WritingReviewView data={{...data, feedbacks: writingAttempts.map(a => ({taskId: a.no === 1001 ? 'task1' : 'task2', score: a.score, userAnswer: a.userAnswer, explanation: a.explanation}))}} nav={nav} err={err} isEmbedded={true} />
        </div>
      )}

      {/* ✅ Đưa Total score xuống dưới cùng */}
      <div className="card" style={{ marginTop: 40, marginBottom: 12, background: data.mode === 3 ? '#f0fdf4' : '', borderColor: data.mode === 3 ? '#86efac' : '' }}>
        <div className="kpi">
          <div className="card" style={{ border: 'none', background: 'transparent' }}>
            <div className="small">{data.mode === 3 ? 'Overall Band (Mô Phỏng VSTEP)' : 'Total score'}</div>
            <div style={{ fontSize: 36, fontWeight: 800, color: data.mode === 3 ? '#166534' : '' }}>
              {data.mode === 3 ? (data.totalScore / 10).toFixed(1) : data.totalScore}
              {data.mode === 3 && <span style={{ fontSize: 16, color: '#15803d', marginLeft: 8 }}>/ 10</span>}
            </div>
          </div>
        </div>

        <div className="hr" style={{ borderColor: data.mode === 3 ? '#bbf7d0' : '' }} />

        <div className="small muted">
          Bắt đầu: {new Date(data.startedAtUtc).toLocaleString()}
          {data.finishedAtUtc ? ` • Nộp: ${new Date(data.finishedAtUtc).toLocaleString()}` : null}
        </div>
      </div>
    </div>
  )
}
