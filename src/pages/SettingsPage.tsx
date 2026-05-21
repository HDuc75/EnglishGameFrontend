import { useEffect, useState } from "react";
import "./settings.css";
import { useTheme } from "../theme/ThemeProvider";

type Toggles = {
  sound: boolean;
  animation: boolean;
  motivation: boolean;
  listening: boolean;
};

const LS_KEY = "englishgame.settings";

export function SettingsPage() {
  const [toggles, setToggles] = useState<Toggles>({
    sound: true,
    animation: true,
    motivation: true,
    listening: true,
  });

  // ✅ Lấy theme từ ThemeProvider (nguồn sự thật duy nhất)
  const { theme, setTheme } = useTheme();

  // ✅ Load toggles từ localStorage (theme để Provider xử lý)
  useEffect(() => {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw);
      if (parsed?.toggles) setToggles(parsed.toggles);
    } catch {
      // ignore
    }
  }, []);

  // ✅ Lưu toggles vào localStorage, đồng thời merge với theme hiện có
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      localStorage.setItem(LS_KEY, JSON.stringify({ ...parsed, toggles, theme }));
    } catch {
      localStorage.setItem(LS_KEY, JSON.stringify({ toggles, theme }));
    }
  }, [toggles, theme]);

  const setToggle = (key: keyof Toggles) => {
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="settingsWrap">
      <h1 className="settingsTitle">Cài đặt riêng</h1>

      <div className="settingsSection">
        <h2 className="settingsSectionTitle">Cài đặt trải nghiệm học</h2>

        <div className="row">
          <div className="rowText">
            <div className="rowLabel">Hiệu ứng âm thanh</div>
          </div>
          <button
            className={"toggle" + (toggles.sound ? " on" : "")}
            onClick={() => setToggle("sound")}
          />
        </div>

        <div className="row">
          <div className="rowText">
            <div className="rowLabel">Hiệu ứng hoạt hình</div>
          </div>
          <button
            className={"toggle" + (toggles.animation ? " on" : "")}
            onClick={() => setToggle("animation")}
          />
        </div>

        <div className="row">
          <div className="rowText">
            <div className="rowLabel">Thông báo khích lệ</div>
          </div>
          <button
            className={"toggle" + (toggles.motivation ? " on" : "")}
            onClick={() => setToggle("motivation")}
          />
        </div>

        <div className="row">
          <div className="rowText">
            <div className="rowLabel">Bài tập nghe</div>
          </div>
          <button
            className={"toggle" + (toggles.listening ? " on" : "")}
            onClick={() => setToggle("listening")}
          />
        </div>
      </div>

      <div className="settingsSection">
        <h2 className="settingsSectionTitle">Giao diện</h2>

        <div className="row">
          <div className="rowText">
            <div className="rowLabel">Chế độ</div>
            <div className="rowHint">Chọn dark/light</div>
          </div>

          <select
            className="select"
            value={theme}
            onChange={(e) => setTheme(e.target.value as "dark" | "light")}
          >
            <option value="dark">BẬT (Dark)</option>
            <option value="light">TẮT (Light)</option>
          </select>
        </div>
      </div>
    </div>
  );
}