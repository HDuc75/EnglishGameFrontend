export type CefrLevel = 0 | 1 // A2=0, B1=1
export type UserRole = 0 | 1 // Learner=0, Admin=1
export enum GameMode {
  QuizSprint = 0,
  DialogueRoleplay = 1,
  Writing = 2,
  FullExam = 3,
}

export type TopicResponse = {
  id: string
  name: string
  description?: string | null
}

export type AuthResponse = {
  userId: string
  fullName: string
  email: string
  role: UserRole
  level: CefrLevel
  token: string
}

export type StartGameRequest = {
  mode: GameMode
  topicId: string
  level: CefrLevel
  questionCount?: number

  // ✅ NEW: bắt buộc tạo quiz bằng AI (bỏ qua content có sẵn)
  forceAi?: boolean
}

export type ClientQuestion = {
  no: number
  skill?: string | null   // vocabulary | reading | listening | grammar | speaking
  format?: string | null
  passage?: string | null // reading passage or dialogue transcript
  question: string
  options: string[]
}

export type StartGameResponse = {
  sessionId: string
  topicId: string
  topicName: string
  level: CefrLevel
  mode: GameMode
  content: {
    type: string
    level: string
    topic: string
    questions: ClientQuestion[]
  }
}

export type SubmitAnswerItem = { no: number; answer: string }

export type SubmitGameRequest = {
  sessionId: string
  answers: SubmitAnswerItem[]
}

export type PerQuestionResult = {
  no: number
  isCorrect: boolean
  score: number
  explanation: string
}

export type SubmitGameResponse = {
  sessionId: string
  totalScore: number
  results: PerQuestionResult[]
}

export type SubmitWritingItem = {
  taskId: string
  content: string
}

export type SubmitWritingRequest = {
  sessionId: string
  answers: SubmitWritingItem[]
}

export type WritingFeedback = {
  taskId: string
  score: number
  grammarFeedback: string
  vocabularyFeedback: string
  coherenceFeedback: string
  taskFulfillmentFeedback: string
  overallComment: string
}

export interface SubmitWritingResponse {
  sessionId: string;
  totalScore: number;
  feedbacks: WritingFeedback[];
}

export interface SubmitSpeakingItem {
  partId: string;
  transcript: string;
}

export interface SubmitSpeakingRequest {
  sessionId: string;
  answers: SubmitSpeakingItem[];
}

export interface SpeakingFeedback {
  partId: string;
  score: number;
  pronunciationFeedback: string;
  fluencyFeedback: string;
  contentFeedback: string;
  overallComment: string;
}

export interface SubmitSpeakingResponse {
  sessionId: string;
  totalScore: number;
  feedbacks: SpeakingFeedback[];
}

export interface FinishExamResponse {
  sessionId: string;
  overallScore: number;
  feedbackSummary: string;
}

export type HistoryItem = {
  id: string
  mode: GameMode
  level: CefrLevel
  topic: string
  totalScore: number
  startedAtUtc: string
  finishedAtUtc: string | null
}

export type ReviewStatus = 0 | 1 | 2 // Pending/Approved/Rejected
export type AiContentType = 0 | 1 | 2 // Quiz/Dialogue/WritingPrompt

export type PendingAiContentResponse = {
  id: string
  type: AiContentType
  level: CefrLevel
  topicId: string
  topicName: string
  status: ReviewStatus
  createdAtUtc: string
}