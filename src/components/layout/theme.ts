export const THEME_COOKIE = "titan_theme";
export const THEMES = ["light", "dark", "system"] as const;
export type ThemeChoice = (typeof THEMES)[number];

export function normalizeTheme(value: string | undefined): ThemeChoice {
  return (THEMES as readonly string[]).includes(value ?? "") ? (value as ThemeChoice) : "system";
}
