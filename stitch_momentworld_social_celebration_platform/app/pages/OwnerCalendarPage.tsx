import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useParams } from "react-router";
import { DoorGrid } from "../components/calendar/DoorGrid";
import { Button } from "../components/common/Button";
import { AppShell } from "../components/common/AppShell";
import { Toast } from "../components/common/Toast";
import { OwnerCalendarSettings } from "../components/owner/OwnerCalendarSettings";
import { OwnerHeader } from "../components/owner/OwnerHeader";
import { RevealConfirmModal, WishRevealModal } from "../components/owner/WishRevealModal";
import { SharePanel } from "../components/owner/SharePanel";
import { usePrivatePage } from "../components/common/usePrivatePage";
import { api, copyText } from "../lib/api";
import { revealReducer } from "../lib/reveal-state";
import type { CalendarDoor, OwnerCalendar, PublicRevealedWish, RevealedWish } from "../types/calendar";
import { getCalendarTheme } from "../config/calendar-themes";
import { attributedShareUrl } from "../lib/share";
import { recordClientGrowthEvent } from "../lib/growth";
import { CalendarAnalyticsPanel } from "../components/owner/CalendarAnalyticsPanel";
type RevealView = { doorNumber: number; wish: RevealedWish; animation: "first-reveal" | "read" };

export function OwnerCalendarPage() {
  const { id = "" } = useParams();
  const [calendar, setCalendar] = useState<OwnerCalendar | null>(null);
  const [title, setTitle] = useState("");
  const [pendingDoor, setPendingDoor] = useState<CalendarDoor | null>(null);
  const [revealed, setRevealed] = useState<RevealView | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revealPhase, dispatchReveal] = useReducer(revealReducer, "idle");
  const mutationRef = useRef(false);
  const refreshRef = useRef(false);
  usePrivatePage(calendar?.calendar.title ?? "Owner calendar");

  const load = useCallback(async () => {
    const value = await api<OwnerCalendar>(`/api/calendars/${id}/owner`);
    const safeDoors: CalendarDoor[] = value.doors.map(door => ({
      id: door.id,
      day_number: door.day_number,
      reveal_date: door.reveal_date,
      contentStatus: door.wish_id ? "filled" : "empty",
      revealStatus: door.opened_at ? "opened" : "locked",
      sender: door.sender ?? null,
      opened_at: door.opened_at ?? null,
      wish_id: door.wish_id ?? null,
    }));
    const safeValue = { calendar: value.calendar, doors: safeDoors, today: value.today };
    setCalendar(safeValue);
    setTitle(value.calendar.title);
    return safeValue;
  }, [id]);

  useEffect(() => { let active = true; load().catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Owner access could not be verified."); }); return () => { active = false; }; }, [load]);
  const refreshCalendar = useCallback(async (quiet = false) => {
    if (refreshRef.current || mutationRef.current) return;
    refreshRef.current = true;
    setRefreshing(true);
    try {
      await load();
      setError("");
      if (!quiet) setNotice("Calendar refreshed.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Calendar could not be refreshed.");
    } finally {
      refreshRef.current = false;
      setRefreshing(false);
    }
  }, [load]);
  useEffect(() => {
    const onFocus = () => { void refreshCalendar(true); };
    const onVisibility = () => { if (document.visibilityState === "visible") void refreshCalendar(true); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refreshCalendar]);
  const readyDoors = useMemo(() => calendar?.doors.filter(door => door.contentStatus === "filled" && door.revealStatus !== "opened" && door.reveal_date <= calendar.today) ?? [], [calendar]);
  const filledCount = calendar?.doors.filter(door => door.contentStatus === "filled").length ?? 0;
  const openedCount = calendar?.doors.filter(door => door.revealStatus === "opened").length ?? 0;
  const closeRevealConfirm = useCallback(() => { setPendingDoor(null); dispatchReveal({ type: "reset" }); }, []);
  const closeShare = useCallback(() => { setShareOpen(false); setCopied(false); }, []);
  const closeWish = useCallback(() => { setRevealed(null); dispatchReveal({ type: "reset" }); }, []);

  async function saveTitle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (refreshRef.current) return;
    mutationRef.current = true;
    setBusy(true);
    setError("");
    try {
      await api(`/api/calendars/${id}/owner`, { method: "PATCH", body: JSON.stringify({ title }) });
      await load();
      setNotice("Calendar title saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Calendar title could not be saved.");
    } finally { mutationRef.current = false; setBusy(false); }
  }

  async function openShare() {
    setError("");
    try {
      const result = await api<{ publicId: string; shareUrl: string }>(`/api/calendars/${id}/share`);
      setShareUrl(result.shareUrl);
      setShareOpen(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Share details could not be loaded."); }
  }

  async function copyShare() {
    try { await copyText(attributedShareUrl(shareUrl, "copy")); void recordClientGrowthEvent(id, "share_clicked", "copy"); setCopied(true); setNotice("Your calendar link is copied and ready to share."); }
    catch { setError("The link could not be copied. Select it and copy it instead."); }
  }

  async function revealDoor(door: CalendarDoor) {
    if (!calendar || refreshRef.current || mutationRef.current || door.contentStatus !== "filled" || door.reveal_date > calendar.today) return;
    mutationRef.current = true;
    dispatchReveal({ type: "request" });
    setBusy(true);
    setError("");
    try {
      const result = await api<{ wish: RevealedWish }>(`/api/calendars/${id}/doors/${door.id}/reveal`, { method: "POST", body: JSON.stringify({}) });
      dispatchReveal({ type: "success" });
      setCalendar(current => current ? { ...current, doors: current.doors.map(item => item.id === door.id ? { ...item, revealStatus: "opened" } : item) } : current);
      setPendingDoor(null);
      setRevealed({ doorNumber: door.day_number, wish: result.wish, animation: "first-reveal" });
      setNotice("A surprise has been revealed.");
    } catch (cause) { dispatchReveal({ type: "failure" }); setError(cause instanceof Error ? cause.message : "This wish could not be revealed."); }
    finally { mutationRef.current = false; setBusy(false); }
  }

  async function readRevealed(door: CalendarDoor) {
    if (mutationRef.current) return;
    mutationRef.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await api<PublicRevealedWish>(`/api/calendars/${id}/doors/${door.id}/revealed-wish`);
      setRevealed({ doorNumber: door.day_number, wish: result, animation: "read" });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "This wish could not be opened."); }
    finally { mutationRef.current = false; setBusy(false); }
  }

  function askReveal(door: CalendarDoor) {
    if (!calendar || door.reveal_date > calendar.today || door.contentStatus !== "filled") return;
    setPendingDoor(door);
  }

  if (!calendar) return <AppShell compact><main className="page-message" aria-busy={!error}>{error ? <><h1>Your calendar could not be opened</h1><p role="alert">{error}</p><Button variant="outline" onClick={() => { setError(""); load().catch(cause => setError(cause instanceof Error ? cause.message : "Owner access could not be verified.")); }}>Try again</Button></> : <><span className="loading-orbit" aria-hidden="true" /><p>Gathering your wishes…</p></>}</main></AppShell>;

  const theme = getCalendarTheme(calendar.calendar.theme_id);
  const themePageStyle = { "--theme-scene": theme.sceneImages?.[0] ? `url("${theme.sceneImages[0]}")` : "none", "--theme-page-bg": theme.background } as CSSProperties;
  return <AppShell compact hideHeader>
    <main className="owner-page themed-calendar-page" data-theme={theme.id} style={themePageStyle}>
      <OwnerHeader title={calendar.calendar.title} theme={theme.name} onShare={openShare} />
      <section className="owner-hero">
        <div className="owner-hero__title"><p className="mw-eyebrow">YOUR CELEBRATION CALENDAR</p><h1>{calendar.calendar.title}</h1><p>Secret wishes, waiting behind twelve little doors.</p></div>
        <OwnerCalendarSettings title={title} ownerName={calendar.calendar.owner_name} timezone={calendar.calendar.timezone} startDate={calendar.calendar.start_date} busy={busy} onTitleChange={setTitle} onSave={saveTitle} />
        <section className="calendar-progress" aria-label="Calendar progress">
          <div className="calendar-progress__copy"><span><strong>{filledCount}</strong> / 12 wishes received</span><span><strong>{openedCount}</strong> revealed</span></div>
          <div className="calendar-progress__track" role="progressbar" aria-label="Wishes received" aria-valuemin={0} aria-valuemax={12} aria-valuenow={filledCount}><span style={{ width: `${(filledCount / 12) * 100}%` }} /></div>
          <div className="calendar-progress__footer"><span>{readyDoors.length ? `Door ${String(readyDoors[0]!.day_number).padStart(2, "0")} is ready today` : "The next surprise is still tucked away"}</span><span>Today · {calendar.today}</span></div>
        </section>
        <div className="owner-hero__actions"><Button onClick={() => readyDoors[0] && askReveal(readyDoors[0])} disabled={!readyDoors.length || busy}>{readyDoors.length ? "✧  Open today’s surprise" : "All caught up for today"}</Button><Button variant="outline" onClick={openShare}>↗  Invite friends</Button></div>
      </section>

      <CalendarAnalyticsPanel publicId={id} />

    <section className="doors-section" aria-labelledby="doors-heading">
        <div className="doors-section__heading"><div><p className="mw-eyebrow">THE WAITING ROOM</p><h2 id="doors-heading">Twelve days of little wonders</h2></div><div className="doors-section__tools"><p>Each door opens on its own day</p><Button variant="outline" onClick={() => { void refreshCalendar(); }} disabled={refreshing || busy} aria-label="Refresh calendar">{refreshing ? "Refreshing…" : "↻ Refresh"}</Button></div></div>
        {calendar.doors.length ? <DoorGrid doors={calendar.doors} today={calendar.today} themeId={calendar.calendar.theme_id} onSelect={readRevealed} onReveal={askReveal} /> : <div className="calendar-empty"><span aria-hidden="true">✧</span><h3>Your doors are on their way</h3><p>Refresh in a moment to see your twelve doors.</p></div>}
      </section>
      <div className="owner-sticky-actions"><Button variant="outline" onClick={openShare}>↗ Share</Button><Button onClick={() => readyDoors[0] && askReveal(readyDoors[0])} disabled={!readyDoors.length || busy}>{readyDoors.length ? "Open today" : "No wish ready"}</Button></div>
      {notice && <Toast>{notice}</Toast>}{error && <Toast tone="error">{error}</Toast>}
    </main>
    {shareOpen && <SharePanel url={shareUrl} calendarPublicId={id} copied={copied} onCopy={copyShare} onClose={closeShare} />}
    {pendingDoor && <RevealConfirmModal doorNumber={pendingDoor.day_number} revealDate={pendingDoor.reveal_date} onConfirm={() => revealDoor(pendingDoor)} onClose={closeRevealConfirm} busy={busy} error={error} />}
    {revealed && <WishRevealModal doorNumber={revealed.doorNumber} wish={revealed.wish} themeId={calendar?.calendar.theme_id} animation={revealed.animation} phase={revealed.animation === "first-reveal" ? revealPhase : undefined} onPhaseChange={dispatchReveal} onClose={closeWish} />}
  </AppShell>;
}
