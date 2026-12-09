import type { CSSProperties } from "react";
import { getCalendarTheme, type CalendarThemeId } from "../../config/calendar-themes";
import { formatCalendarPreviewDate, getCalendarPreviewDates } from "../../lib/calendar-preview";

interface CalendarLivePreviewProps {
  title: string;
  themeId: CalendarThemeId;
  startDate: string;
  timezone: string;
}

export function CalendarLivePreview({ title, themeId, startDate, timezone }: CalendarLivePreviewProps) {
  const theme = getCalendarTheme(themeId);
  const dates = getCalendarPreviewDates(startDate);
  const palette = {
    "--preview-background": theme.background,
    "--preview-door": theme.doorColor,
    "--preview-accent": theme.accentColor,
  } as CSSProperties;

  return <aside className={`calendar-live-preview calendar-live-preview--${theme.id}`} data-theme={theme.id} style={palette} aria-labelledby="calendar-preview-title">
    <div className="calendar-live-preview__header">
      <div>
        <p className="mw-eyebrow">A LITTLE SNEAK PEEK</p>
        <h2 id="calendar-preview-title">Your 12-door calendar</h2>
      </div>
      <span className="calendar-live-preview__theme">{theme.name}</span>
    </div>
    <div className="calendar-live-preview__plaque" aria-live="polite">
      <span aria-hidden="true">✦</span>
      <strong>{title.trim() || "Your calendar name"}</strong>
      <span aria-hidden="true">✦</span>
    </div>
    <ol className="calendar-live-preview__doors" aria-label="Preview of twelve reveal dates">
      {Array.from({ length: 12 }, (_, index) => {
        const date = dates[index];
        return <li className="calendar-live-preview__door" data-door-number={index + 1} key={index}>
          <div className="calendar-live-preview__door-face">
            <span className="calendar-live-preview__wood" aria-hidden="true" />
            <span className="calendar-live-preview__decoration" aria-hidden="true">{theme.decorativeStyle === "hearts" ? "♥" : theme.decorativeStyle === "evergreen" ? "❧" : theme.decorativeStyle === "confetti" ? "✦" : "✧"}</span>
            <span className="calendar-live-preview__number">{String(index + 1).padStart(2, "0")}</span>
            <span className="calendar-live-preview__handle" aria-hidden="true" />
          </div>
          {date ? <time className="calendar-live-preview__date" dateTime={date}>{formatCalendarPreviewDate(date)}</time> : <span className="calendar-live-preview__date">Choose a date</span>}
        </li>;
      })}
    </ol>
    <p className="calendar-live-preview__timezone"><span aria-hidden="true">◷</span> Reveal dates in <strong>{timezone || "your time zone"}</strong></p>
    <p className="sr-only">This is a preview only. No wishes have been added yet.</p>
  </aside>;
}
