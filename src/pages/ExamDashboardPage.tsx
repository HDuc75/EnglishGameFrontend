import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getSession, finishExam } from '../api/endpoints'
import './exam-dashboard.css'

export default function ExamDashboardPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()

  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // State: Khóa UI nếu đã nộp bài thành công của kỹ năng đó
  const [isListeningLocked, setListeningLocked] = useState(false)
  const [isReadingLocked, setReadingLocked] = useState(false)
  const [isWritingLocked, setWritingLocked] = useState(false)
  const [isSpeakingLocked, setSpeakingLocked] = useState(false)

  useEffect(() => {
    if (!sessionId) return
    loadSession()
  }, [sessionId])

  const loadSession = async () => {
    try {
      const data = await getSession(sessionId!)
      setSession(data)
      
      // Determine locked state using backend answers array
      const hasListening = data.answers?.some((a: any) => a.no >= 1 && a.no <= 35)
      const hasReading = data.answers?.some((a: any) => a.no >= 36 && a.no <= 75)
      // For writing: check both backend AND localStorage (backup in case timing/caching issues)
      const hasWritingBackend = data.answers?.some((a: any) => a.no === 1001 || a.no === 1002)
      const hasWritingLocal = localStorage.getItem(`vstep_writing_submitted_${sessionId}`) === 'true'
      const hasWriting = hasWritingBackend || hasWritingLocal

      // For speaking: same dual-check pattern
      const hasSpeakingBackend = data.answers?.some((a: any) => a.no >= 2001 && a.no <= 2003)
      const hasSpeakingLocal = localStorage.getItem(`vstep_speaking_submitted_${sessionId}`) === 'true'
      const hasSpeaking = hasSpeakingBackend || hasSpeakingLocal

      if (hasListening) setListeningLocked(true)
      if (hasReading) setReadingLocked(true)
      if (hasWriting) setWritingLocked(true)
      if (hasSpeaking) setSpeakingLocked(true)
      
    } catch (err: any) {
      setError(err.message || 'Lỗi tải đề thi')
    } finally {
      setLoading(false)
    }
  }

  const navigateToSkill = (skillRoute: string) => {
    navigate(`/exam/${sessionId}/${skillRoute}`)
  }

  const handleFinishExam = async () => {
    if (!window.confirm("Bạn có chắc chắn muốn nộp TẤT CẢ bài thi để lấy điểm tổng kết không?")) return

    try {
      setLoading(true)
      await finishExam(sessionId!)
      alert("Nộp bài thi thành công!")
      navigate('/review/' + sessionId)
    } catch(err: any) {
      alert("Lỗi nộp bài: " + err.message)
      setLoading(false)
    }
  }

  if (loading) return <div className="p-8 text-center text-gray-500">Đang khởi tạo bài thi VSTEP...</div>
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>
  if (!session) return null

  // Check if all are locked
  const allCompleted = isListeningLocked && isReadingLocked && isWritingLocked && isSpeakingLocked

  return (
    <div className="exam-dashboard-container">
      <div className="header">
        <h1>VSTEP Full Exam - {session.topic}</h1>
        <p className="subtitle">Hoàn thành tất cả 4 kỹ năng bên dưới để nhận chứng chỉ Mô Phỏng VSTEP</p>
      </div>

      <div className="modules-grid">
        {/* NGHE MÔ ĐUN */}
        <div className={`module-card ${isListeningLocked ? 'locked' : ''}`} onClick={() => !isListeningLocked && navigateToSkill('listening')}>
          <div className="module-title">Nghe (Listening)</div>
          <div className="module-meta">⏳ 40 Phút</div>
          <div className="module-status">
            {isListeningLocked ? <span className="completed-tag">✔️ Đã nộp</span> : "Bấm để làm bài"}
          </div>
        </div>

        {/* ĐỌC MÔ ĐUN */}
        <div className={`module-card ${isReadingLocked ? 'locked' : ''}`} onClick={() => !isReadingLocked && navigateToSkill('reading')}>
          <div className="module-title">Đọc (Reading)</div>
          <div className="module-meta">⏳ 60 Phút</div>
          <div className="module-status">
            {isReadingLocked ? <span className="completed-tag">✔️ Đã nộp</span> : "Bấm để làm bài"}
          </div>
        </div>

        {/* VIẾT MÔ ĐUN */}
        <div className={`module-card ${isWritingLocked ? 'locked' : ''}`} onClick={() => !isWritingLocked && navigateToSkill('writing')}>
          <div className="module-title">Viết (Writing)</div>
          <div className="module-meta">⏳ 60 Phút</div>
          <div className="module-status">
            {isWritingLocked ? <span className="completed-tag">✔️ Đã nộp</span> : "Bấm để làm bài"}
          </div>
        </div>

        {/* NÓI MÔ ĐUN */}
        <div className={`module-card ${isSpeakingLocked ? 'locked' : ''}`} onClick={() => !isSpeakingLocked && navigateToSkill('speaking')}>
          <div className="module-title">Nói (Speaking)</div>
          <div className="module-meta">⏳ 12 Phút</div>
          <div className="module-status">
            {isSpeakingLocked ? <span className="completed-tag">✔️ Đã nộp</span> : "Bấm để làm bài"}
          </div>
        </div>
      </div>

      <div className="action-footer">
        <button 
          className={`finish-exam-btn ${allCompleted ? 'pulse' : ''}`} 
          onClick={handleFinishExam}
        >
          Hoàn Thành Bài Thi Toàn Diện
        </button>
      </div>
    </div>
  )
}
