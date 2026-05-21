import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getTopics, labels, startGame } from '@/api/endpoints'
import { useAuth } from '@/auth/AuthProvider'
import { CefrLevel, GameMode, TopicResponse } from '@/types/api'
import { saveSession } from '@/utils/sessionCache'
import './topics.css'

const MIN_Q = 5
const MAX_Q = 50

export function TopicsPage() {
  const nav = useNavigate()
  const { auth } = useAuth()

  const [topics, setTopics] = useState<TopicResponse[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const [level, setLevel] = useState<CefrLevel>(auth?.level ?? 0)
  const mode: GameMode = GameMode.FullExam

  // lưu dạng string để UX nhập mượt
  const [questionCounts, setQuestionCounts] = useState<Record<string, string>>({})

  useEffect(() => {
    ;(async () => {
      try {
        setErr(null)
        const list = await getTopics()
        setTopics(list)
      } catch (e: any) {
        setErr(e?.response?.data?.message || e?.message || 'Failed to load topics')
      }
    })()
  }, [])

  useEffect(() => {
    if (auth) setLevel(auth.level)
  }, [auth])

  const canPlay = !!auth

  const blurb = useMemo(() => {
    if (auth) return `Chào ${auth.fullName}! Chọn chủ đề để bắt đầu.`
    return 'Bạn có thể xem danh sách chủ đề. Để chơi quiz, hãy đăng nhập.'
  }, [auth])

  function clampInt(n: number) {
    if (!Number.isFinite(n)) return MIN_Q
    const x = Math.trunc(n)
    return Math.max(MIN_Q, Math.min(MAX_Q, x))
  }

  function onChangeCount(topicId: string, raw: string) {
    if (raw.trim() === '') {
      setQuestionCounts((p) => ({ ...p, [topicId]: '' }))
      return
    }
    const n = Number(raw)
    if (!Number.isFinite(n)) return

    // chặn 1–4: bật về 5 ngay
    const safe = clampInt(n)
    setQuestionCounts((p) => ({ ...p, [topicId]: String(safe) }))
  }

  function onBlurCount(topicId: string) {
    setQuestionCounts((p) => {
      const cur = (p[topicId] ?? '').trim()
      if (cur === '') return { ...p, [topicId]: String(MIN_Q) }
      const safe = clampInt(Number(cur))
      return { ...p, [topicId]: String(safe) }
    })
  }

  async function onStart(topicId: string) {
    if (!auth) return nav('/login')
    setBusy(topicId + ':start')
    setErr(null)
    try {
      const session = await startGame({ mode, topicId, level, questionCount: 75, forceAi: false })
      saveSession(session)
      nav(`/exam/${session.sessionId}`)
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Start game failed')
    } finally {
      setBusy(null)
    }
  }

  async function onStartAi(topicId: string) {
    if (!auth) return nav('/login')
    setBusy(topicId + ':ai')
    setErr(null)
    try {
      const session = await startGame({ mode, topicId, level, questionCount: 75, forceAi: true })
      saveSession(session)
      nav(`/exam/${session.sessionId}`)
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Generate failed')
    } finally {
      setBusy(null)
    }
  }



  return (
    <div className="eg-page">
      <div className="eg-topics-header">
        <div>
          <h1 className="eg-h1">Topics</h1>
          <p className="eg-muted" style={{ marginTop: 6 }}>
            {blurb}
          </p>
        </div>

        <div className="eg-topics-actions">
          <div className="eg-field">
            <div className="eg-label">Level</div>
            <select
              className="eg-select"
              value={level}
              onChange={(e) => setLevel(Number(e.target.value) as CefrLevel)}
            >
              <option value={0}>A2</option>
              <option value={1}>B1</option>
            </select>
          </div>

          {!auth && (
            <Link className="eg-btn" to="/login">
              Đăng nhập
            </Link>
          )}
        </div>
      </div>

      {err && <div className="eg-alert">{err}</div>}

      {topics === null ? (
        <div className="eg-card">Đang tải…</div>
      ) : (
        <div className="eg-grid">
          {topics.map((t) => {
            const qc = questionCounts[t.id] ?? String(MIN_Q)
            const isLoading = busy === t.id + ':start' || busy === t.id + ':ai'

            return (
              <div key={t.id} className="eg-card eg-topic-card">
                <div className="eg-topic-top">
                  <div className="eg-topic-name">{t.name}</div>
                  <div className="eg-pill">{labels.mode(mode)}</div>
                </div>

                <div className="eg-topic-desc">{t.description || '—'}</div>

                <div className="eg-topic-controls">
                  <div className="eg-field" style={{ flex: 1 }}>
                    <div className="eg-label">Định dạng</div>
                    <div style={{ padding: '10px 14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, color: '#475569' }}>
                      Chuẩn VSTEP (75 câu)<br/>
                      <span style={{fontSize: 12, opacity: 0.8}}>- Listening: 35 câu (3 phần)</span><br/>
                      <span style={{fontSize: 12, opacity: 0.8}}>- Reading: 40 câu (4 bài đọc)</span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gap: 10, width: '100%' }}>
                    {/* Nút Start: dùng cache nếu đã có content, ngay lập tức */}
                    <button
                      className="eg-btn eg-btn-full"
                      disabled={!canPlay || !!busy}
                      onClick={() => onStart(t.id)}
                    >
                      {busy === t.id + ':start'
                        ? <span style={{ fontSize: 13 }}>⏳ Đang trộn đề (VSTEP Full)…</span>
                        : !canPlay ? 'Đăng nhập để thi'
                        : `▶ Bắt Đầu Thi (${labels.level(level)})`}
                    </button>

                    {/* Nút AI: luôn generate mới */}
                    <button
                      className="eg-btn secondary eg-btn-full"
                      disabled={!canPlay || !!busy}
                      onClick={() => onStartAi(t.id)}
                      title="Generate câu hỏi mới bằng AI"
                    >
                      {busy === t.id + ':ai'
                        ? <span style={{ fontSize: 13 }}>⏳ Gốc rễ tạo mới nguyên đề (AI ~3-5 phút)…</span>
                        : !canPlay ? 'Đăng nhập để thi'
                        : `🔄 Đề Mới Tinh (${labels.level(level)})`}
                    </button>
                  </div>

                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}