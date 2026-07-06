const STORAGE_KEY = "font";

type Font = "sans" | "serif" | "mono";

function isFont(value: string | null): value is Font {
  return value === "sans" || value === "serif" || value === "mono";
}

function getPreferredFont(): Font {
  const stored = localStorage.getItem(STORAGE_KEY);
  return isFont(stored) ? stored : "sans";
}

function applyFont(font: Font): void {
  document.documentElement.dataset.font = font;
}

export function initFont(select: HTMLSelectElement): void {
  const font = getPreferredFont();
  select.value = font;
  applyFont(font);

  select.addEventListener("change", () => {
    const next = isFont(select.value) ? select.value : "sans";
    localStorage.setItem(STORAGE_KEY, next);
    applyFont(next);
  });
}
