import { Link } from "react-router";
import { CalendarLivePreview } from "../components/calendar/CalendarLivePreview";
import { AppShell } from "../components/common/AppShell";
import { InviteLinkPanel } from "../components/owner/InviteLinkPanel";
import { SocialShareButtons } from "../components/owner/SocialShareButtons";
import { usePrivatePage } from "../components/common/usePrivatePage";
import type { CalendarThemeId } from "../config/calendar-themes";

export interface CreatedCalendarResponse {
  calendar: { publicId: string; title: string; ownerName: string; doors: number };
  shareUrl: string;
  ownerUrl: string;
}

export function CalendarCreatedSuccess({ created, themeId, startDate, timezone }: { created: CreatedCalendarResponse; themeId: CalendarThemeId; startDate: string; timezone: string }) {
  usePrivatePage("Calendar created");
  const ownerPath = new URL(created.ownerUrl, window.location.origin);
  const safeOwnerUrl = ownerPath.origin === window.location.origin && ownerPath.pathname === `/owner/${created.calendar.publicId}` && !ownerPath.search && !ownerPath.hash
    ? `${ownerPath.pathname}`
    : null;

  return <AppShell compact><main className="created-success">
    <section className="created-success__intro" aria-labelledby="created-success-title">
      <span className="created-success__seal" aria-hidden="true">✦</span>
      <p className="mw-eyebrow">A LITTLE MAGIC IS READY</p>
      <h1 id="created-success-title">Your Calendar Is Ready!</h1>
      <h2>{created.calendar.title}</h2>
      <p>Your little celebration is ready to be shared. Invite your favorite people to leave a secret wish behind a door.</p>
      <p className="created-success__days">12 Days of Wishes <span aria-hidden="true">·</span> {created.calendar.doors} doors</p>
    </section>

    <div className="created-success__layout">
      <CalendarLivePreview title={created.calendar.title} themeId={themeId} startDate={startDate} timezone={timezone} />
      <div className="created-success__actions">
        <InviteLinkPanel shareUrl={created.shareUrl} calendarPublicId={created.calendar.publicId} />
        <SocialShareButtons shareUrl={created.shareUrl} calendarPublicId={created.calendar.publicId} />
        {safeOwnerUrl ? <Link to={safeOwnerUrl} className="mw-button mw-button--gold created-success__owner-button">Open My Calendar <span aria-hidden="true">→</span></Link> : <p className="mw-error" role="alert">Your calendar was created, but its private management link is unavailable. Return to your calendar from this browser’s recent page.</p>}
        <Link to="/" className="created-success__home">Back to WishSpark</Link>
      </div>
    </div>
  </main></AppShell>;
}
