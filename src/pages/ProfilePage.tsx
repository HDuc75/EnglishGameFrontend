import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import { labels } from "@/api/endpoints";
import type { CefrLevel } from "@/types/api";
import "./profile.css";

export function ProfilePage() {
  const nav = useNavigate();
  const { auth, logout } = useAuth();

  const info = useMemo(() => {
    const u = (auth as any)?.user ?? (auth as any) ?? null;
    if (!u) return null;

    const roleNum = Number(u.role);
    const levelNum = Number(u.level) as CefrLevel;

    return {
      fullName: u.fullName ?? u.name ?? u.username ?? "User",
      email: u.email ?? "—",
      roleLabel: labels.role(isNaN(roleNum) ? 0 : roleNum), // ✅ Admin/Learner
      levelLabel: labels.level(isNaN(levelNum) ? (1 as CefrLevel) : levelNum), // ✅ A2/B1
      xp: u.xp ?? u.totalXp ?? "—",
    };
  }, [auth]);

  const onLogout = () => {
    logout();
    nav("/login");
  };

  return (
    <div className="container">
      <h1 className="h1">Hồ sơ</h1>

      <div className="card profileCard">
        {!info ? (
          <div className="muted">Không tìm thấy thông tin người dùng.</div>
        ) : (
          <>
            <div className="profileGrid">
              <div className="profileLabel">Họ tên</div>
              <div className="profileValue">{info.fullName}</div>

              <div className="profileLabel">Email</div>
              <div className="profileValue">{info.email}</div>

              <div className="profileLabel">Vai trò</div>
              <div className="profileValue">{info.roleLabel}</div>

              <div className="profileLabel">Level</div>
              <div className="profileValue">{info.levelLabel}</div>

              <div className="profileLabel">XP</div>
              <div className="profileValue">{info.xp}</div>
            </div>

            <div className="profileActions">
              <button className="btn danger" onClick={onLogout}>
                Đăng xuất
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}