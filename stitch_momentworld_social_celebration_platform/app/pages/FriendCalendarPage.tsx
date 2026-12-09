import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams } from "react-router";
import { AppShell } from "../components/common/AppShell";
import { Button } from "../components/common/Button";
import { Modal } from "../components/common/Modal";
import { Toast } from "../components/common/Toast";
import { DoorGrid } from "../components/calendar/DoorGrid";
import { api, copyText } from "../lib/api";
import type { CalendarDoor, PublicCalendar } from "../types/calendar";
import { usePrivatePage } from "../components/common/usePrivatePage";

const stickers = ["star", "heart", "gift", "snowflake", "sparkle", "bell"];

export function FriendCalendarPage() {
  const { id = "" } = useParams();
  const [data, setData] = useState<PublicCalendar | null>(null);
  const [selected, setSelected] = useState<CalendarDoor | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  usePrivatePage(data?.calendar.title ?? "Shared calendar");

  const load = useCallback(async () => {
    await api(`/api/calendars/${id}/guest-session`, { method: "POST" });
    const [calendar, status] = await Promise.all([
      api<PublicCalendar>(`/api/calendars/${id}`),
      api<{ remaining: number }>(`/api/calendars/${id}/guest-status`),
    ]);
    setData(calendar);
    setRemaining(status.remaining);
  }, [id]);

  useEffect(() => { let active = true; load().catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Calendar could not be loaded."); }); return () => { active = false; }; }, [load]);
  const closeWish = useCallback(() => setSelected(null), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const anonymous = form.has("anonymous");
    try {
      const result = await api<{ remaining: number }>(`/api/calendars/${id}/wishes`, { method: "POST", body: JSON.stringify({ doorId: selected.id, senderName: form.get("senderName"), message: form.get("message"), stickerId: form.get("stickerId"), anonymous }) });
      setData(current => current && ({ ...current, doors: current.doors.map(door => door.id === selected.id ? { ...door, contentStatus: "filled", sender: anonymous ? "Anonymous" : String(form.get("senderName") || "Friend") } : door) }));
      setRemaining(result.remaining);
      setSelected(null);
      setNotice("Your surprise is hidden!");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your wish could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    try { await copyText(window.location.href); setNotice("Calendar link copied."); }
    catch { setError("Copy was unavailable. You can copy the address bar link."); }
  }

  if (!data) return <AppShell compact><main className="page-message" aria-busy={!error}>{error ? <><h1>We could not open this calendar</h1><p role="alert">{error}</p><Button variant="outline" onClick={() => { setError(""); load().catch(cause => setError(cause instanceof Error ? cause.message : "Calendar could not be loaded.")); }}>Try again</Button></> : <><span className="loading-orbit" aria-hidden="true" /><p>Opening your calendar…</p></>}</main></AppShell>;

  return <AppShell compact><main className="friend-page">
    <p className="mw-eyebrow">YOU’RE INVITED</p>
    <h1>{data.calendar.title}</h1>
    <p className="friend-page__invite">{data.calendar.owner_name} invited you to leave a little surprise.</p>
    <p className="quota-pill" aria-live="polite"><span aria-hidden="true">✦</span>{remaining} {remaining === 1 ? "wish" : "wishes"} left from this browser</p>
    <DoorGrid doors={data.doors} today="" mode="friend" canSubmit={remaining !== null && remaining > 0} onSelect={setSelected} />
    <div className="friend-actions"><Button variant="outline" onClick={share}>↗ Share calendar</Button></div>
    {notice && <Toast>{notice}</Toast>}{error && <Toast tone="error">{error}</Toast>}
  </main>
  {selected && <Modal title={`Leave a wish for door ${selected.day_number}`} onClose={closeWish}>
    <form className="mw-form wish-form" onSubmit={submit}>
      <label>Your name<input name="senderName" maxLength={20} autoComplete="name" /></label>
      <label>Your wish<textarea name="message" required maxLength={200} rows={4} autoFocus /></label>
      <label>Choose a sticker<select name="stickerId">{stickers.map(sticker => <option value={sticker} key={sticker}>{sticker}</option>)}</select></label>
      <label className="checkbox-label"><input name="anonymous" type="checkbox" /> Hide my name</label>
      <div className="modal-actions"><Button type="button" variant="quiet" onClick={closeWish}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send surprise"}</Button></div>
      {error && <p className="mw-error" role="alert">{error}</p>}
    </form>
  </Modal>}
  </AppShell>;
}
