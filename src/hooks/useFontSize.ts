import { useEffect, useState } from "react";

const FONT_SIZE_STORAGE_KEY = "flowpilot-font-size";

export type FontSize = "small" | "medium" | "large";

function readFontSize(): FontSize {
  const stored = localStorage.getItem(FONT_SIZE_STORAGE_KEY);
  if (stored === "small" || stored === "medium" || stored === "large") {
    return stored;
  }
  return "medium";
}

export function useFontSize(): {
  fontSize: FontSize;
  setFontSize: (next: FontSize) => void;
} {
  const [fontSize, setFontSize] = useState<FontSize>(() => readFontSize());

  useEffect(() => {
    document.documentElement.setAttribute("data-font-size", fontSize);
    localStorage.setItem(FONT_SIZE_STORAGE_KEY, fontSize);
  }, [fontSize]);

  return { fontSize, setFontSize };
}
