import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

type Theme = "light" | "dark";

type ThemeContextValue = {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const SETTINGS_KEY = "englishgame.settings";
const LEGACY_THEME_KEY = "eg_theme";

function readThemeFromStorage(): Theme {
  try {
    // 1) ưu tiên theme trong englishgame.settings
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.theme === "light" || parsed?.theme === "dark") return parsed.theme;
    }

    // 2) fallback key cũ (nếu code cũ có dùng)
    const legacy = localStorage.getItem(LEGACY_THEME_KEY);
    if (legacy === "light" || legacy === "dark") return legacy;
  } catch {
    // ignore
  }

  // 3) fallback theo hệ điều hành
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
  return prefersDark ? "dark" : "light";
}

function applyThemeToDom(theme: Theme) {
  // data-theme để CSS/theme framework đọc
  document.documentElement.setAttribute("data-theme", theme);

  // class để cover trường hợp CSS đang dựa vào .theme-dark
  const isDark = theme === "dark";
  document.documentElement.classList.toggle("theme-dark", isDark);
  document.body.classList.toggle("theme-dark", isDark);
}

function persistTheme(theme: Theme) {
  // Lưu vào englishgame.settings mà KHÔNG làm mất các toggle khác
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const next = { ...parsed, theme };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme }));
  }

  // lưu thêm key legacy để tương thích nếu nơi khác còn đọc
  localStorage.setItem(LEGACY_THEME_KEY, theme);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => readThemeFromStorage());

  const setTheme = (t: Theme) => setThemeState(t);
  const toggleTheme = () => setThemeState((prev) => (prev === "dark" ? "light" : "dark"));

  // Khi theme thay đổi: apply DOM + lưu storage
  useEffect(() => {
    applyThemeToDom(theme);
    persistTheme(theme);
  }, [theme]);

  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}