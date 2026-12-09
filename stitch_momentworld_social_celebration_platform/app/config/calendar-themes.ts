export type CalendarThemeId = "ny" | "house" | "valentine" | "graduation";
export type ThemeDecoration = "stars" | "evergreen" | "hearts" | "confetti";

export interface CalendarTheme {
  id: CalendarThemeId;
  name: string;
  description: string;
  background: string;
  doorColor: string;
  accentColor: string;
  decorativeStyle: ThemeDecoration;
}

export const CALENDAR_THEMES: readonly CalendarTheme[] = [
  { id: "ny", name: "New Year", description: "Midnight wishes and champagne gold.", background: "#211b42", doorColor: "#792b38", accentColor: "#e8bf73", decorativeStyle: "stars" },
  { id: "house", name: "Cozy House", description: "Warm wood, candlelight, and evergreen.", background: "#242b36", doorColor: "#684735", accentColor: "#bdc89a", decorativeStyle: "evergreen" },
  { id: "valentine", name: "Valentine’s Day", description: "Burgundy doors with a soft rose glow.", background: "#30203c", doorColor: "#792b48", accentColor: "#f08faf", decorativeStyle: "hearts" },
  { id: "graduation", name: "Graduation", description: "A plum-and-gold toast to what comes next.", background: "#211d3d", doorColor: "#51416c", accentColor: "#edcf88", decorativeStyle: "confetti" },
] as const;

export function isCalendarThemeId(value: string): value is CalendarThemeId {
  return CALENDAR_THEMES.some(theme => theme.id === value);
}

export function getCalendarTheme(themeId: CalendarThemeId): CalendarTheme {
  return CALENDAR_THEMES.find(theme => theme.id === themeId) ?? CALENDAR_THEMES[0];
}
