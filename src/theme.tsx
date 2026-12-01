import { useEffect, useState, useSyncExternalStore } from "react";
import { Icon } from "./icons";
export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#111827" : "#f7f8fc");
    window.dispatchEvent(new Event("saifi-theme-change"));
    try {
      localStorage.setItem("saifi-theme", theme);
    } catch {
      /* Theme preference is optional. */
    }
  }, [theme]);
  return (
    <button
      className="theme-toggle"
      onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
      aria-label={
        theme === "light" ? "تفعيل الوضع الداكن" : "تفعيل الوضع الفاتح"
      }
      title={theme === "light" ? "الوضع الداكن" : "الوضع الفاتح"}
    >
      <Icon name={theme === "light" ? "moon" : "sun"} />
    </button>
  );
}
const subscribe = (callback: () => void) => {
  window.addEventListener("saifi-theme-change", callback);
  return () => window.removeEventListener("saifi-theme-change", callback);
};
export function useActiveTheme() {
  return useSyncExternalStore(subscribe, () =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  );
}
