import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { AppShell } from "../components/common/AppShell";
import { Button } from "../components/common/Button";
import { Modal } from "../components/common/Modal";
import { Toast } from "../components/common/Toast";
import { DoorGrid } from "../components/calendar/DoorGrid";
import { WishRevealModal } from "../components/owner/WishRevealModal";
import { api, copyText } from "../lib/api";
import { guestQuotaLabel } from "../lib/calendar";
import type { CalendarDoor, PublicCalendar, PublicRevealedWish } from "../types/calendar";
import { usePrivatePage } from "../components/common/usePrivatePage";
import { getCalendarTheme } from "../config/calendar-themes";
import { recordClientGrowthEvent, shareChannelFromLocation } from "../lib/growth";
import { attributedShareUrl } from "../lib/share";

const stickers = ["star", "heart", "gift", "snowflake", "sparkle", "bell"] as const;
type WishDraft = { senderName: string; message: string; stickerId: typeof stickers[number]; anonymous: boolean };
const emptyDraft: WishDraft = { senderName: "", message: "", stickerId: "star", anonymous: false };

export function FriendCalendarPage() {
  const { id = "" } = useParams();
  const [data, setData] = useState<PublicCalendar | null>(null);
  const [selected, setSelected] = useState<CalendarDoor | null>(null);
  const [revealed, setRevealed] = useState<PublicRevealedWish | null>(null);
  const [readingDoor, setReadingDoor] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [draftDoorId, setDraftDoorId] = useState<string | null>(null);
  const [draft, setDraft] = useState<WishDraft>(emptyDraft);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [manualShare, setManualShare] = useState(false);
  const [wishSubmitted, setWishSubmitted] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const shareInput = useRef<HTMLInputElement>(null);
  const refreshRef = useRef(false);
  const bootstrapRef = useRef(false);
  const guestSessionCalendarId = useRef<string | null>(null);
  const selectedRef = useRef(selected);
  const busyRef = useRef(busy);
  selectedRef.current = selected;
  busyRef.current = busy;
  usePrivatePage(data?.calendar.title ?? "Shared calendar");

  const fetchCalendarData = useCallback(async () => {
    const [calendar, status] = await Promise.all([
      api<PublicCalendar>(`/api/calendars/${id}`),
      api<{ remaining: number }>(`/api/calendars/${id}/guest-status`),
    ]);
    setData(calendar);
    setRemaining(status.remaining);
  }, [id]);

  const load = useCallback(async () => {
    if (bootstrapRef.current) return;
    bootstrapRef.current = true;
    try {
      if (guestSessionCalendarId.current !== id) {
        await api(`/api/calendars/${id}/guest-session?via=${shareChannelFromLocation()}`, { method: "POST" });
        guestSessionCalendarId.current = id;
      }
      await fetchCalendarData();
    } finally {
      bootstrapRef.current = false;
    }
  }, [fetchCalendarData, id]);

  const refreshCalendar = useCallback(async (quiet = false) => {
    if (refreshRef.current || bootstrapRef.current || (quiet && (selectedRef.current !== null || busyRef.current)) || guestSessionCalendarId.current !== id) return;
    refreshRef.current = true;
    setRefreshing(true);
    try {
      await fetchCalendarData();
      if (!quiet) {
        setError("");
        setNotice("Calendar updated.");
      }
    } catch (cause) {
      if (!quiet) setError(cause instanceof Error ? cause.message : "Calendar could not be refreshed.");
    } finally {
      refreshRef.current = false;
      setRefreshing(false);
    }
  }, [fetchCalendarData, id]);

  useEffect(() => {
    let active = true;
    load().catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Calendar could not be loaded."); });
    return () => { active = false; };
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

  useEffect(() => {
    if (manualShare) shareInput.current?.select();
  }, [manualShare]);

  const closeWish = useCallback(() => {
    if (busy) return;
    setSelected(null);
    setError("");
  }, [busy]);
  const closeRevealed = useCallback(() => setRevealed(null), []);
  const closeManualShare = useCallback(() => setManualShare(false), []);

  async function selectDoor(door: CalendarDoor) {
    if (readingDoor) return;
    setError("");
    if (door.revealStatus === "opened") {
      setReadingDoor(door.id);
      try {
        const wish = await api<PublicRevealedWish>(`/api/calendars/${id}/doors/${door.id}/revealed-wish`);
        setRevealed(wish);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "This surprise could not be opened.");
      } finally {
        setReadingDoor(null);
      }
      return;
    }
    if (door.contentStatus !== "empty" || remaining === null || remaining <= 0) return;
    if (draftDoorId !== door.id) {
      setDraftDoorId(door.id);
      setDraft(emptyDraft);
    }
    setSelected(door);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || busy) return;
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const hideName = form.has("anonymous");
    try {
      const result = await api<{ remaining: number }>(`/api/calendars/${id}/wishes`, {
        method: "POST",
        body: JSON.stringify({ doorId: selected.id, senderName: form.get("senderName"), message: form.get("message"), stickerId: form.get("stickerId"), anonymous: hideName }),
      });
      setData(current => current && ({
        ...current,
        doors: current.doors.map(door => door.id === selected.id ? { ...door, contentStatus: "filled", revealStatus: "locked", sender: null } : door),
      }));
      setRemaining(result.remaining);
      setWishSubmitted(true);
      setSelected(null);
      setDraftDoorId(null);
      setDraft(emptyDraft);
      setNotice("Your surprise is hidden!");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your wish could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    try {
      await copyText(attributedShareUrl(window.location.href, "copy"));
      void recordClientGrowthEvent(id, "share_clicked", "copy");
      setNotice("Calendar link copied.");
    } catch {
      setManualShare(true);
      setError("");
    }
  }

  if (!data) return <AppShell compact><main className="page-message" aria-busy={!error}>
    {error ? <><h1>We could not open this calendar</h1><p role="alert">{error}</p><Button variant="outline" onClick={() => { setError(""); load().catch(cause => setError(cause instanceof Error ? cause.message : "Calendar could not be loaded.")); }}>Try again</Button></> : <><span className="loading-orbit" aria-hidden="true" /><p>Opening your calendar…</p></>}
  </main></AppShell>;

  const theme = getCalendarTheme(data.calendar.theme_id);
  const themePageStyle = { "--theme-scene": theme.sceneImages?.[0] ? `url("${theme.sceneImages[0]}")` : "none", "--theme-page-bg": theme.background } as CSSProperties;
  return <AppShell compact><main className="friend-page themed-calendar-page" data-theme={theme.id} style={themePageStyle}>
    <p className="mw-eyebrow">YOU’RE INVITED</p>
    <h1>{data.calendar.title}</h1>
    <p className="friend-page__invite"><strong>{data.calendar.owner_name}</strong> invited you to leave a little surprise.</p>
    <div className="friend-quota" aria-live="polite"><p className="quota-pill"><span aria-hidden="true">✦</span><strong>{guestQuotaLabel(remaining)}</strong></p><span>Shared browser identity limit</span></div>
    <DoorGrid doors={data.doors} today="" mode="friend" themeId={data.calendar.theme_id} canSubmit={remaining !== null && remaining > 0} onSelect={door => { void selectDoor(door); }} />
    {wishSubmitted && <section className="friend-create-cta" aria-labelledby="friend-create-cta-title"><div><p className="mw-eyebrow">PASS THE MAGIC ON</p><h2 id="friend-create-cta-title">Loved leaving a little surprise?</h2><p>Create your own calendar and invite your friends to join.</p></div><Link className="mw-button mw-button--gold" to={`/?ref=${encodeURIComponent(id)}`} onClick={() => { void recordClientGrowthEvent(id, "friend_create_clicked", shareChannelFromLocation()); }}>Create Your Own Calendar <span aria-hidden="true">→</span></Link></section>}
    {readingDoor && <p className="friend-page__reading" role="status">Opening the revealed surprise…</p>}
    <div className="friend-actions"><Button variant="outline" onClick={() => { void refreshCalendar(); }} disabled={refreshing} aria-label="Refresh calendar">{refreshing ? "Refreshing…" : "↻ Refresh"}</Button><Button variant="outline" onClick={share}>↗ Share calendar</Button></div>
    {notice && <Toast>{notice}</Toast>}{error && !selected && <Toast tone="error">{error}</Toast>}
  </main>
  {selected && <Modal title={`Leave a wish for door ${selected.day_number}`} onClose={closeWish}>
    <form className="mw-form wish-form" onSubmit={submit}>
      <label>Your name<input name="senderName" maxLength={20} autoComplete="name" value={draft.senderName} onChange={event => { const senderName = event.currentTarget.value; setDraft(current => ({ ...current, senderName })); }} required={!draft.anonymous} disabled={busy} /></label>
      <label>Your wish<textarea name="message" required maxLength={200} rows={4} value={draft.message} disabled={busy} onChange={event => { const message = event.currentTarget.value; setDraft(current => ({ ...current, message })); }} aria-describedby="wish-counter" /></label>
      <p className="wish-form__counter" id="wish-counter" aria-live="polite">{draft.message.length} / 200 characters</p>
      <label>Choose a sticker<select name="stickerId" value={draft.stickerId} onChange={event => { const stickerId = event.currentTarget.value as WishDraft["stickerId"]; setDraft(current => ({ ...current, stickerId })); }} disabled={busy}>{stickers.map(sticker => <option value={sticker} key={sticker}>{sticker}</option>)}</select></label>
      <label className="checkbox-label"><input name="anonymous" type="checkbox" checked={draft.anonymous} onChange={event => { const anonymous = event.currentTarget.checked; setDraft(current => ({ ...current, anonymous })); }} disabled={busy} /> Hide my name</label>
      <div className="modal-actions"><Button type="button" variant="quiet" onClick={closeWish} disabled={busy}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send surprise"}</Button></div>
      {error && <p className="mw-error" role="alert">{error}</p>}
    </form>
  </Modal>}
  {revealed && <WishRevealModal doorNumber={revealed.doorNumber} wish={revealed} themeId={data?.calendar.theme_id} onClose={closeRevealed} />}
  {manualShare && <Modal title="Copy your calendar link" onClose={closeManualShare}><div className="share-panel"><p>Copy this invitation link to share the calendar with friends.</p><label>Your calendar link<input ref={shareInput} aria-label="Your calendar link" readOnly value={window.location.href} onFocus={event => event.currentTarget.select()} /></label><div className="modal-actions"><Button variant="outline" onClick={closeManualShare}>Done</Button></div></div></Modal>}
  </AppShell>;
}
