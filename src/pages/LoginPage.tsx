import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import { login, register, forgotPassword, labels } from "@/api/endpoints";
import type { CefrLevel } from "@/types/api";
import AnimatedMascot, { MascotStatus } from "@/components/AnimatedMascot";
import "./login-w3.css";

type Tab = "login" | "register";

export function LoginPage() {
  const nav = useNavigate();
  const { set } = useAuth();

  const [tab, setTab] = useState<Tab>("login");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // mascot state
  const [mascotStatus, setMascotStatus] = useState<MascotStatus>("idle");

  // password visibility
  const [showPassword, setShowPassword] = useState(false);

  // login
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);

  // register
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [level, setLevel] = useState<CefrLevel>(1);

  const canSubmit = useMemo(() => {
    if (tab === "login") return identifier.trim().length > 0 && password.length > 0;
    return fullName.trim().length > 0 && email.trim().length > 0 && password.length > 0;
  }, [tab, identifier, fullName, email, password]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      if (tab === "login") {
        const res = await login({ identifier, password });
        set(res);
        nav("/topics");
      } else {
        const res = await register({ fullName, email, password, level });
        set(res);
        nav("/topics");
      }
    } catch (err: any) {
      setMsg(err?.response?.data?.message || err?.message || "Có lỗi xảy ra");
    } finally {
      setLoading(false);
      setMascotStatus("idle");
    }
  }

  async function onForgot() {
    setMsg(null);
    if (!identifier.trim() && !email.trim()) {
      setMsg("Nhập Email để gửi quên mật khẩu nhé.");
      return;
    }
    const usedEmail = email.trim() ? email.trim() : identifier.trim();
    setLoading(true);
    try {
      const res = await forgotPassword({ email: usedEmail });
      if (res?.token) setMsg(`DEV token: ${res.token} (expires: ${res.expiresUtc ?? "—"})`);
      else setMsg(res?.message || "Đã gửi yêu cầu quên mật khẩu.");
    } catch (err: any) {
      setMsg(err?.response?.data?.message || err?.message || "Không gửi được yêu cầu");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w3-bg">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
        
        <AnimatedMascot status={mascotStatus} />

        <div className="w3-wrap" style={{ position: 'relative', zIndex: 10 }}>
          <div className="w3-title">
            {tab === "login" ? "EXISTING LOGIN FORM" : "REGISTER NEW ACCOUNT"}
          </div>
          <div className="w3-subtitle">
            {tab === "login" ? "LOGIN HERE" : "SIGN UP HERE"}
          </div>

          <div className="w3-tabs">
            <button
              type="button"
              className={"w3-tab" + (tab === "login" ? " active" : "")}
              onClick={() => setTab("login")}
            >
              Login
            </button>
            <button
              type="button"
              className={"w3-tab" + (tab === "register" ? " active" : "")}
              onClick={() => setTab("register")}
            >
              Register
            </button>
          </div>

          {msg && <div className="w3-alert">{msg}</div>}

          <form onSubmit={onSubmit}>
            {tab === "login" ? (
              <>
                <div className="w3-field">
                  <div className="w3-label">EMAIL</div>
                  <div className="w3-inputWrap">
                    <input
                      className="w3-input"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      onFocus={() => setMascotStatus("typing")}
                      onBlur={() => setMascotStatus("idle")}
                      placeholder="Email hoặc Họ tên"
                      autoComplete="username"
                    />
                    <span className="w3-iconRight">✉️</span>
                  </div>
                </div>

                <div className="w3-field">
                  <div className="w3-label">PASSWORD</div>
                  <div className="w3-inputWrap">
                    <input
                      className="w3-input"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setMascotStatus("hide")}
                      onBlur={() => setMascotStatus("idle")}
                      placeholder="Password"
                      autoComplete="current-password"
                      style={{ paddingRight: "44px" }}
                    />
                    <button 
                      type="button" 
                      className="w3-iconBtn" 
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                    >
                      {showPassword ? "👁️" : "🔒"}
                    </button>
                  </div>
                </div>

                <div className="w3-row">
                  <label className="w3-remember">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    Remember me
                  </label>

                  <button type="button" className="w3-link" onClick={onForgot} disabled={loading}>
                    Forgot password?
                  </button>
                </div>

                <button className="w3-btn" type="submit" disabled={!canSubmit || loading} onMouseEnter={() => setMascotStatus("idle")}>
                  {loading ? "..." : "LOGIN"}
                </button>

                <div className="w3-footer">
                  To Register New Account →
                  <button type="button" onClick={() => setTab("register")}>
                    Click Here
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="w3-field">
                  <div className="w3-label">FULL NAME</div>
                  <div className="w3-inputWrap">
                    <input
                      className="w3-input"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      onFocus={() => setMascotStatus("typing")}
                      onBlur={() => setMascotStatus("idle")}
                      placeholder="Họ tên"
                      autoComplete="name"
                    />
                    <span className="w3-iconRight">👤</span>
                  </div>
                </div>

                <div className="w3-field">
                  <div className="w3-label">EMAIL</div>
                  <div className="w3-inputWrap">
                    <input
                      className="w3-input"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onFocus={() => setMascotStatus("typing")}
                      onBlur={() => setMascotStatus("idle")}
                      placeholder="Email"
                      autoComplete="email"
                    />
                    <span className="w3-iconRight">✉️</span>
                  </div>
                </div>

                <div className="w3-field">
                  <div className="w3-label">LEVEL</div>
                  <select
                    className="w3-input"
                    value={level}
                    onChange={(e) => setLevel(Number(e.target.value) as CefrLevel)}
                  >
                    <option value={0}>{labels.level(0 as CefrLevel)}</option>
                    <option value={1}>{labels.level(1 as CefrLevel)}</option>
                  </select>
                </div>

                <div className="w3-field">
                  <div className="w3-label">PASSWORD</div>
                  <div className="w3-inputWrap">
                    <input
                      className="w3-input"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setMascotStatus("hide")}
                      onBlur={() => setMascotStatus("idle")}
                      placeholder="Password"
                      autoComplete="new-password"
                      style={{ paddingRight: "44px" }}
                    />
                    <button 
                      type="button" 
                      className="w3-iconBtn" 
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                    >
                      {showPassword ? "👁️" : "🔒"}
                    </button>
                  </div>
                </div>

                <div className="w3-row">
                  <span />
                  <button type="button" className="w3-link" onClick={onForgot} disabled={loading}>
                    Forgot password?
                  </button>
                </div>

                <button className="w3-btn" type="submit" disabled={!canSubmit || loading} onMouseEnter={() => setMascotStatus("idle")}>
                  {loading ? "..." : "REGISTER"}
                </button>

                <div className="w3-footer">© {new Date().getFullYear()} EnglishGame</div>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}