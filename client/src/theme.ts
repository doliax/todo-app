const STORAGE_KEY = "theme";

type Theme = "light" | "dark";

function getPreferredTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: Theme, toggleButton: HTMLElement): void {
  document.documentElement.dataset.theme = theme;
  toggleButton.textContent = theme === "dark" ? "☀️" : "🌙";
}

export function initTheme(toggleButton: HTMLElement): void {
  let theme = getPreferredTheme();
  applyTheme(theme, toggleButton);

  toggleButton.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEY, theme);
    applyTheme(theme, toggleButton);
  });
}
