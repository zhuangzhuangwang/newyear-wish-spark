import type { FormEvent } from "react";
import { Button } from "../common/Button";

export function OwnerCalendarSettings({ title, ownerName, timezone, startDate, busy, onTitleChange, onSave }: { title: string; ownerName: string; timezone: string; startDate: string; busy: boolean; onTitleChange: (value: string) => void; onSave: (event: FormEvent<HTMLFormElement>) => void }) {
  return <section className="calendar-intro" aria-label="Calendar settings">
    <details className="calendar-title-editor"><summary>Edit calendar name</summary><form className="calendar-title-form" onSubmit={onSave}>
      <label htmlFor="calendar-title">Calendar title<input id="calendar-title" name="title" value={title} maxLength={80} onChange={event => onTitleChange(event.target.value)} /></label>
      <Button type="submit" variant="outline" disabled={busy || !title.trim()}>Save name</Button>
    </form></details>
    <p className="calendar-owner-line">Created by <strong>{ownerName}</strong><span aria-hidden="true"> · </span><span>{timezone}</span></p>
    <div className="calendar-date-summary"><span className="calendar-date-summary__icon" aria-hidden="true">✧</span><span>First door opens <strong>{startDate}</strong></span><span className="calendar-date-summary__dot" aria-hidden="true">•</span><span>12 daily surprises</span></div>
  </section>;
}
