import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import AppShell from "@/layouts/AppShell";
import { ProfilePage } from "@/pages/ProfilePage";
import { LoginPage } from "@/pages/LoginPage";
import { TopicsPage } from "@/pages/TopicsPage";
import { GamePage } from "@/pages/GamePage";
import { WritingPage } from "@/pages/WritingPage";
import { HistoryPage } from "@/pages/HistoryPage";
import { ReviewPage } from "@/pages/ReviewPage";
import { AdminPage } from "@/pages/AdminPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { LeaderboardPage } from "@/pages/LeaderboardPage";
import ExamDashboardPage from "@/pages/ExamDashboardPage";
import { SpeakingPage } from "@/pages/SpeakingPage";
import { AdminRoute } from "@/components/AdminRoute";
import { ChatPage } from "@/pages/ChatPage";
export function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Protected + Layout */}
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/topics" element={<TopicsPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/exam/:sessionId" element={<ExamDashboardPage />} />
        <Route path="/exam/:sessionId/listening" element={<GamePage filterSkill="listening" timeLimitMinutes={40} />} />
        <Route path="/exam/:sessionId/reading" element={<GamePage filterSkill="reading" timeLimitMinutes={60} />} />
        <Route path="/exam/:sessionId/writing" element={<WritingPage timeLimitMinutes={60} />} />
        <Route path="/exam/:sessionId/speaking" element={<SpeakingPage timeLimitMinutes={12} />} />
        <Route path="/game/:sessionId" element={<GamePage />} />
        <Route path="/writing/:sessionId" element={<WritingPage />} />
        <Route path="/review/:sessionId" element={<ReviewPage />} />
        <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/chat" element={<ChatPage />} />
        {/* fallback khi đã login */}
        <Route path="*" element={<Navigate to="/topics" replace />} />
      </Route>
    </Routes>
  );
}

