import { api } from './client'
import {
  AuthResponse,
  CefrLevel,
  GameMode,
  HistoryItem,
  PendingAiContentResponse,
  ReviewStatus,
  StartGameRequest,
  StartGameResponse,
  SubmitGameRequest,
  SubmitGameResponse,
  SubmitWritingRequest,
  SubmitWritingResponse,
  SubmitSpeakingRequest,
  SubmitSpeakingResponse,
  TopicResponse,
  FinishExamResponse
} from '@/types/api'

export async function register(input: {
  fullName: string
  email: string
  password: string
  level: CefrLevel
}): Promise<AuthResponse> {
  const { data } = await api.post('/api/auth/register', input)
  return data
}

export async function login(input: {
  identifier: string
  password: string
}): Promise<AuthResponse> {
  const { data } = await api.post('/api/auth/login', input)
  return data
}

export async function getTopics(): Promise<TopicResponse[]> {
  const { data } = await api.get('/api/topics')
  return data
}

// ✅ NEW: Leaderboard
export type LeaderboardRow = {
  rank: number
  userId: string
  fullName: string
  role: number
  level: number
  xp: number
  totalScore: number
  completedSessions: number
}
export async function getLeaderboard(params?: { top?: number; level?: CefrLevel | "all" }): Promise<LeaderboardRow[]> {
  const { data } = await api.get("/api/leaderboard", {
    params: {
      top: params?.top ?? 50,
      ...(params?.level === "all" || params?.level == null ? {} : { level: params.level }),
    },
  });
  return data;
}

export async function submitGame(req: SubmitGameRequest): Promise<SubmitGameResponse> {
  const { data } = await api.post('/api/game/submit', req)
  return data
}

export async function submitWriting(req: SubmitWritingRequest): Promise<SubmitWritingResponse> {
  const { data } = await api.post('/api/game/submit-writing', req)
  return data
}

export const finishExam = async (sessionId: string): Promise<FinishExamResponse> => {
  const { data } = await api.post(`/api/game/finish-exam/${sessionId}`)
  return data
}

export async function getHistory(): Promise<HistoryItem[]> {
  const { data } = await api.get('/api/game/history')
  return data
}

/**
 * ✅ NEW: lấy session để resume (chưa kết thúc -> làm tiếp)
 * Backend: GET /api/game/session/{id}
 */
export async function getSession(sessionId: string): Promise<any> {
  const { data } = await api.get(`/api/game/session/${sessionId}`)
  return data
}

/**
 * ✅ NEW: lấy dữ liệu để review (đã kết thúc -> xem lại)
 * Backend: GET /api/game/review/{id}
 */
export async function getReview(sessionId: string): Promise<any> {
  const { data } = await api.get(`/api/game/review/${sessionId}`)
  return data
}

// Admin
export async function adminCreateTopic(req: { name: string; description?: string }): Promise<{ id: string }> {
  const { data } = await api.post('/api/admin/topics', req)
  return data
}

export async function adminDeleteTopic(id: string): Promise<{ message: string }> {
  const { data } = await api.delete(`/api/admin/topics/${id}`)
  return data
}

export async function adminListAiContent(status: ReviewStatus = 0): Promise<PendingAiContentResponse[]> {
  const { data } = await api.get('/api/admin/ai-content', { params: { status } })
  return data
}

export async function adminApproveAiContent(id: string): Promise<{ message: string }> {
  const { data } = await api.post(`/api/admin/ai-content/${id}/approve`)
  return data
}

export async function adminRejectAiContent(id: string): Promise<{ message: string }> {
  const { data } = await api.post(`/api/admin/ai-content/${id}/reject`)
  return data
}

export async function adminGenerateQuiz(params: {
  topicId: string
  level: CefrLevel
  count: number
}): Promise<{ id: string; status: number }> {
  const { data } = await api.post('/api/ai/generate/quiz', null, {
    params: {
      topicId: params.topicId,
      level: params.level === 0 ? 'A2' : 'B1',
      count: params.count
    }
  })
  return data
}

export const labels = {
  level: (l: CefrLevel) => (l === 0 ? 'A2' : 'B1'),
  role: (r: number) => (r === 1 ? 'Admin' : 'Learner'),
  mode: (m: GameMode) => (m === 0 ? 'Quiz Sprint' : m === 1 ? 'Dialogue Roleplay' : 'Writing')
}

export async function forgotPassword(input: { email: string }): Promise<{ message: string; token?: string; expiresUtc?: string }> {
  const { data } = await api.post('/api/auth/forgot-password', input)
  return data
}

export async function resetPassword(input: { email: string; token: string; newPassword: string }): Promise<{ message: string }> {
  const { data } = await api.post('/api/auth/reset-password', input)
  return data
}

export type AdminUserDto = {
  id: string
  fullName: string
  email: string
  role: number // 1 Admin, 0 Learner
  level: number // 0 A2, 1 B1
  xp: number
  createdAtUtc: string
}

export async function adminListUsers(params?: {
  role?: 'learner' | 'admin' | 'all'
  q?: string
}): Promise<AdminUserDto[]> {
  const { data } = await api.get('/api/admin/users', { params })
  return data
}

export async function adminSetUserRole(id: string, role: number): Promise<{ message: string }> {
  const { data } = await api.put(`/api/admin/users/${id}/role`, { role })
  return data
}

export async function adminSetUserLevel(id: string, level: number): Promise<{ message: string }> {
  const { data } = await api.put(`/api/admin/users/${id}/level`, { level })
  return data
}

export async function adminResetUserPassword(id: string, newPassword: string): Promise<{ message: string }> {
  const { data } = await api.post(`/api/admin/users/${id}/reset-password`, { newPassword })
  return data
}

export async function adminDeleteUser(id: string): Promise<{ message: string }> {
  const { data } = await api.delete(`/api/admin/users/${id}`)
  return data
}

export async function startGame(req: StartGameRequest): Promise<StartGameResponse> {
  const qcRaw = req.questionCount ?? 5
  const questionCount = Math.max(5, Math.min(50, Number(qcRaw) || 5))

  const { data } = await api.post('/api/game/start', {
    mode: req.mode,
    topicId: req.topicId,
    level: req.level,
    questionCount,
    // ✅ NEW: Force AI generate
    forceAi: !!req.forceAi
  })
  return data
}


export type ChatMessage = { role: "user" | "assistant"; content: string };

export async function chatAi(input: {
  topic?: string;
  level?: string;
  messages: ChatMessage[];
}): Promise<{ reply: string }> {
  const { data } = await api.post("/api/ai/chat", input);
  return data;
}

export async function translateText(text: string): Promise<{ translation: string }> {
  const { data } = await api.get('/api/ai/translate', { params: { text } });
  return data;
}

export async function submitSpeaking(req: SubmitSpeakingRequest): Promise<SubmitSpeakingResponse> {
  const { data } = await api.post('/api/game/submit-speaking', req);
  return data;
}


