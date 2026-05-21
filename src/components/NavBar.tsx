import { useTheme } from "../theme/ThemeProvider";

export default function NavBar() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button onClick={toggleTheme}>
      {theme === "dark" ? "Dark" : "Light"}
    </button>
  );
}