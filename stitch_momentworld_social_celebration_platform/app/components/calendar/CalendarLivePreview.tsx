import { getCalendarTheme, type CalendarThemeId } from "../../config/calendar-themes";
import { formatCalendarPreviewDate, getCalendarPreviewDates } from "../../lib/calendar-preview";
import { ThemeCalendarFrame } from "./ThemeCalendarFrame";

interface CalendarLivePreviewProps {
  title: string;
  themeId: CalendarThemeId;
  startDate: string;
  timezone: string;
}

export function CalendarLivePreview({ title, themeId, startDate, timezone }: CalendarLivePreviewProps) {
  const theme = getCalendarTheme(themeId);
  const dates = getCalendarPreviewDates(startDate);

  return <aside className={`calendar-live-preview calendar-live-preview--${theme.id}`} data-theme={theme.id} aria-label="Live calendar preview">
    <div className="calendar-live-preview__header">
      <div>
        <p className="mw-eyebrow">A LITTLE SNEAK PEEK</p>
      </div>
      <span className="calendar-live-preview__theme">{theme.name}</span>
    </div>
    <div className="calendar-live-preview__meta">
      <h2 id="calendar-preview-title" aria-live="polite">{title.trim() || "Your calendar name"}</h2>
      <p aria-label="Calendar reveal date range and time zone">
        {dates.length === 12 ? <><time dateTime={dates[0]}>{formatCalendarPreviewDate(dates[0])}</time><span aria-hidden="true"> – </span><time dateTime={dates[11]}>{formatCalendarPreviewDate(dates[11])}</time></> : <span>Choose a valid first reveal date</span>}
        <span aria-hidden="true"> · </span>{timezone || "Your time zone"}
      </p>
    </div>
    <ThemeCalendarFrame theme={theme} />
    <p className="calendar-live-preview__hint"><span aria-hidden="true">✧</span> Twelve doors, one little surprise each day.</p>
    <p className="sr-only">This is a preview only. No wishes have been added yet.</p>
  </aside>;
}
