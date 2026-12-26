export function hexToRgbString(hex: string): string {
  const cleaned = hex.replace("#", "").trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgb(${r}, ${g}, ${b})`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace("#", "").trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function isLightHex(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

export function normalizeHex(hex: string): string {
  const trimmed = hex.trim().toUpperCase();
  if (!trimmed.startsWith("#")) return `#${trimmed}`;
  return trimmed;
}

export function formatFinishLabel(finish: string): string {
  switch (finish.toLowerCase()) {
    case "matte":
      return "Matte";
    case "eggshell":
      return "Eggshell";
    case "satin":
      return "Satin";
    case "glossy":
      return "Glossy";
    default:
      return finish;
  }
}

export function getFinishSheenAlpha(finish: string): number {
  switch (finish.toLowerCase()) {
    case "matte":
      return 0;
    case "eggshell":
      return 0.08;
    case "satin":
      return 0.16;
    case "glossy":
      return 0.28;
    default:
      return 0;
  }
}
