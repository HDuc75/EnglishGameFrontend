import { NavLink } from "react-router-dom";
import "./sidebar.css";
import { useAuth } from "@/auth/AuthProvider";

export default function Sidebar() {
  const { auth } = useAuth();
  const isAdmin = auth?.role === 1;

  return (
    <div className="sidebar">
      <div className="brand">
        <span className="brandText">EnglishGame</span>
      </div>

      <nav className="nav">
        <NavLink to="/topics" className={({ isActive }) => "navItem" + (isActive ? " active" : "")}>
          <span className="navIcon">🏠</span>
          <span>Topics</span>
        </NavLink>

        <NavLink to="/history" className={({ isActive }) => "navItem" + (isActive ? " active" : "")}>
          <span className="navIcon">📊</span>
          <span>Lịch sử</span>
        </NavLink>

        <NavLink to="/settings" className={({ isActive }) => "navItem" + (isActive ? " active" : "")}>
          <span className="navIcon">⚙️</span>
          <span>Cài đặt</span>
        </NavLink>

        <NavLink to="/profile" className={({ isActive }) => "navItem" + (isActive ? " active" : "")}>
          <span className="navIcon">👤</span>
          <span>Hồ sơ</span>
        </NavLink>

        <NavLink to="/leaderboard" className={({ isActive }) => "navItem" + (isActive ? " active" : "")}>
          <span className="navIcon">🏆</span>
          <span>Bảng xếp hạng</span>
        </NavLink>

        <NavLink to="/chat" className={({ isActive }) => "navItem" + (isActive ? " active" : "")}>
          <span className="navIcon">🤖</span>
          <span>Chatbot</span>
        </NavLink>

        {/* Chỉ Admin mới thấy mục này */}
        {isAdmin && (
          <>
            <div className="navDivider" />
            <NavLink to="/admin" className={({ isActive }) => "navItem navItemAdmin" + (isActive ? " active" : "")}>
              <span className="navIcon">🛡️</span>
              <span>Quản lý người dùng</span>
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebarFooter">
        <div className="hint">Học mỗi ngày 5 phút ✨</div>
      </div>
    </div>
  );
}