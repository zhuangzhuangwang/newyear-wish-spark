import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes, useNavigate, useParams } from "react-router";
import "./style.css";

type Door = { id: string; day_number: number; reveal_date: string; contentStatus?: "empty" | "filled"; revealStatus?: "locked" | "opened"; sender?: string | null; opened_at?: string | null; wish_id?: string | null; message?: string | null; sticker_id?: string | null };
type Calendar = { public_id: string; owner_name: string; title: string; theme_id: string; timezone: string; start_date: string };
type PublicCalendar = { calendar: Calendar; doors: Door[] };
type OwnerCalendar = { calendar: Calendar; doors: Door[]; today: string };
type ApiResult<T> = { data: T } | { error: { code: string; message: string } };
const themes = [{ id: "ny", label: "New Year" }, { id: "house", label: "Cozy House" }, { id: "valentine", label: "Valentine" }, { id: "graduation", label: "Graduation" }];
const stickers = ["star", "heart", "gift", "snowflake", "sparkle", "bell"];

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { credentials: "same-origin", ...init, headers: { ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers } });
  const result = await response.json() as ApiResult<T>;
  if (!response.ok || !("data" in result)) throw new Error("error" in result ? result.error.message : `Request failed (${response.status})`);
  return result.data;
}
function usePrivatePage(title: string) {
  useEffect(() => {
    document.title = `${title} · MomentWorld`;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) { meta = document.createElement("meta"); meta.name = "robots"; document.head.appendChild(meta); }
    meta.content = "noindex,nofollow";
  }, [title]);
}
function Home() { return <main className="shell"><nav><b>✦ MomentWorld</b><span>Magical Midnight</span></nav><section className="hero"><p className="eyebrow">12 DAYS OF WISHES</p><h1>A little magic,<br />waiting behind every door.</h1><p>Invite the people you love to leave secret wishes. Open one together each day.</p><Link className="button" to="/create">Create your calendar <span>→</span></Link></section><div className="stars">✦ · ✧ · ✦</div></main>; }

declare global { interface Window { turnstile?: { render: (el: HTMLElement, options: { sitekey: string; callback: (token: string) => void; "expired-callback": () => void; "error-callback": () => void }) => string; remove: (widgetId: string) => void } } }
function Turnstile({ onToken, onError }: { onToken: (token: string | null) => void; onError: (message: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  useEffect(() => {
    if (!siteKey) return;
    let widget = "";
    let cancelled = false;
    const render = () => {
      if (!cancelled && container.current && window.turnstile) widget = window.turnstile.render(container.current, { sitekey: siteKey, callback: onToken, "expired-callback": () => onToken(null), "error-callback": () => { onToken(null); onError("Security check failed. Please retry it."); } });
    };
    if (window.turnstile) render();
    else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile="true"]');
      const script = existing ?? document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; script.async = true; script.defer = true; script.dataset.turnstile = "true";
      script.addEventListener("load", render); script.addEventListener("error", () => onError("Security verification could not load.")); if (!existing) document.head.appendChild(script);
    }
    return () => { cancelled = true; if (widget) window.turnstile?.remove(widget); };
  }, [siteKey, onToken, onError]);
  return siteKey ? <div ref={container} aria-label="Security verification" /> : <p className="hint">Local development uses the local Turnstile bypass. Set VITE_TURNSTILE_SITE_KEY for production builds.</p>;
}
function Create() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [token, setToken] = useState<string | null>(null);
  const turnstileRequired = import.meta.env.PROD && import.meta.env.VITE_APP_ENV !== "development";
  const setTokenStable = React.useCallback((value: string | null) => setToken(value), []);
  const setErrorStable = React.useCallback((value: string) => setError(value), []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const created = await api<{ ownerUrl: string }>("/api/calendars", { method: "POST", body: JSON.stringify({ ownerName: form.get("ownerName"), title: form.get("title"), themeId: form.get("themeId"), timezone: form.get("timezone"), startDate: form.get("startDate"), turnstileToken: token }) });
      navigate(created.ownerUrl);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Calendar could not be created."); setToken(null); setBusy(false); }
  }
  const defaultZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const todayParts = new Intl.DateTimeFormat("en-CA", { timeZone: defaultZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const today = `${todayParts.find(part => part.type === "year")?.value}-${todayParts.find(part => part.type === "month")?.value}-${todayParts.find(part => part.type === "day")?.value}`;
  return <main className="form-shell"><Link to="/">← MomentWorld</Link><h1>Create your calendar</h1><p>Choose the first reveal day. We will create twelve consecutive daily doors in your time zone.</p><form onSubmit={submit}>
    <label>Your name<input name="ownerName" required maxLength={40} autoComplete="name" /></label><label>Calendar name<input name="title" required maxLength={80} placeholder="A year of little surprises" /></label>
    <label>Theme<select name="themeId">{themes.map(theme => <option value={theme.id} key={theme.id}>{theme.label}</option>)}</select></label>
    <label>First reveal date<input type="date" name="startDate" required min={today} defaultValue={today} /></label>
    <label>Calendar time zone<input name="timezone" required maxLength={64} defaultValue={defaultZone} list="timezones" /><datalist id="timezones"><option value="UTC" /><option value="America/Los_Angeles" /><option value="America/New_York" /><option value="Europe/London" /><option value="Asia/Shanghai" /><option value="Asia/Tokyo" /></datalist></label>
    <Turnstile onToken={setTokenStable} onError={setErrorStable} />{turnstileRequired && !import.meta.env.VITE_TURNSTILE_SITE_KEY && <p className="error" role="alert">Calendar creation is unavailable until the Turnstile site key is configured.</p>}<button className="button" disabled={busy || (turnstileRequired && !import.meta.env.VITE_TURNSTILE_SITE_KEY) || (!!import.meta.env.VITE_TURNSTILE_SITE_KEY && !token)}>{busy ? "Creating…" : "Create calendar"}</button>{error && <p className="error" role="alert">{error}</p>}
  </form></main>;
}
function Party() {
  const { id = "" } = useParams(); const [data, setData] = useState<PublicCalendar | null>(null); const [door, setDoor] = useState<Door | null>(null); const [error, setError] = useState(""); const [remaining, setRemaining] = useState<number | null>(null); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState("");
  usePrivatePage(data?.calendar.title ?? "Shared calendar");
  useEffect(() => { let active = true; (async () => { try { await api(`/api/calendars/${id}/guest-session`, { method: "POST" }); const calendar = await api<PublicCalendar>(`/api/calendars/${id}`); const status = await api<{ remaining: number }>(`/api/calendars/${id}/guest-status`); if (active) { setData(calendar); setRemaining(status.remaining); } } catch (cause) { if (active) setError(cause instanceof Error ? cause.message : "Calendar could not be loaded."); } })(); return () => { active = false; }; }, [id]);
  async function fill(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!door) return; setBusy(true); setError(""); const form = new FormData(event.currentTarget); try { const result = await api<{ remaining: number }>(`/api/calendars/${id}/wishes`, { method: "POST", body: JSON.stringify({ doorId: door.id, senderName: form.get("senderName"), message: form.get("message"), stickerId: form.get("stickerId"), anonymous: form.has("anonymous") }) }); setData(current => current && ({ ...current, doors: current.doors.map(item => item.id === door.id ? { ...item, contentStatus: "filled", sender: form.has("anonymous") ? "Anonymous" : String(form.get("senderName") || "Friend") } : item) })); setRemaining(result.remaining); setDoor(null); setNotice("Your surprise is hidden!"); } catch (cause) { setError(cause instanceof Error ? cause.message : "Your wish could not be sent."); } finally { setBusy(false); } }
  async function share() { try { await navigator.clipboard.writeText(location.href); setNotice("Calendar link copied."); } catch { setNotice("Copy was unavailable. You can copy the address bar link."); } }
  if (!data) return <main className="form-shell">{error ? <p className="error" role="alert">{error}</p> : <p>Loading calendar…</p>}</main>;
  return <main className="form-shell"><Link to="/">✦ MomentWorld</Link><h1>{data.calendar.title}</h1><p>{data.calendar.owner_name} invited you to leave a surprise.</p><p>{remaining === null ? "Checking guest session…" : `${remaining} surprise${remaining === 1 ? "" : "s"} remaining`}</p><div className="doors">{data.doors.map(item => <button key={item.id} className={`door ${item.contentStatus}`} disabled={item.contentStatus !== "empty" || remaining === 0} onClick={() => { setDoor(item); setError(""); }} aria-label={`Door ${item.day_number}, ${item.contentStatus}`}><b>{String(item.day_number).padStart(2, "0")}</b><small>{item.contentStatus === "empty" ? "Leave a wish" : item.sender || "Filled"}</small></button>)}</div>
    {door && <form onSubmit={fill}><h2>Surprise for door {door.day_number}</h2><label>Your name<input name="senderName" maxLength={20} /></label><label>Your wish<textarea name="message" required maxLength={200} /></label><label>Sticker<select name="stickerId">{stickers.map(sticker => <option value={sticker} key={sticker}>{sticker}</option>)}</select></label><label className="check"><input name="anonymous" type="checkbox" /> Hide my name</label><button className="button" disabled={busy}>{busy ? "Sending…" : "Send surprise"}</button><button type="button" className="secondary" onClick={() => setDoor(null)}>Cancel</button></form>}
    <div className="actions"><button className="secondary" onClick={share}>Share calendar</button></div>{notice && <p role="status">{notice}</p>}{error && <p className="error" role="alert">{error}</p>}
  </main>;
}
function Owner() {
  const { id = "" } = useParams(); const [data, setData] = useState<OwnerCalendar | null>(null); const [error, setError] = useState(""); const [notice, setNotice] = useState(""); const [selected, setSelected] = useState<Door | null>(null); const [title, setTitle] = useState(""); const [busy, setBusy] = useState(false);
  usePrivatePage(data?.calendar.title ?? "Owner calendar");
  async function load() { const value = await api<OwnerCalendar>(`/api/calendars/${id}/owner`); setData(value); setTitle(value.calendar.title); return value; }
  useEffect(() => { let active = true; api<OwnerCalendar>(`/api/calendars/${id}/owner`).then(value => { if (active) { setData(value); setTitle(value.calendar.title); } }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Owner access denied."); }); return () => { active = false; }; }, [id]);
  async function reveal(item: Door) { if (!window.confirm(`Reveal the wish for door ${item.day_number}?`)) return; setBusy(true); setError(""); try { await api(`/api/calendars/${id}/doors/${item.id}/reveal`, { method: "POST", body: JSON.stringify({}) }); const updated = await load(); setSelected(updated.doors.find(door => door.id === item.id) ?? item); } catch (cause) { setError(cause instanceof Error ? cause.message : "This wish could not be revealed."); } finally { setBusy(false); } }
  async function saveTitle(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); setBusy(true); try { await api(`/api/calendars/${id}/owner`, { method: "PATCH", body: JSON.stringify({ title }) }); await load(); setNotice("Calendar updated."); } catch (cause) { setError(cause instanceof Error ? cause.message : "Calendar could not be updated."); } finally { setBusy(false); } }
  async function share() { try { const result = await api<{ shareUrl: string }>(`/api/calendars/${id}/share`); await navigator.clipboard.writeText(result.shareUrl); setNotice("Share link copied."); } catch (cause) { setError(cause instanceof Error ? cause.message : "Share link could not be copied."); } }
  if (!data) return <main className="form-shell"><Link to="/">✦ MomentWorld</Link>{error ? <p className="error" role="alert">{error}</p> : <p>Loading your calendar…</p>}</main>;
  return <main className="form-shell"><Link to="/">✦ MomentWorld</Link><h1>{data.calendar.title}</h1><p>Created by {data.calendar.owner_name} · {data.calendar.timezone}</p><form className="inline-form" onSubmit={saveTitle}><label>Calendar title<input value={title} onChange={event => setTitle(event.target.value)} maxLength={80} /></label><button className="secondary" disabled={busy}>Save title</button></form><div className="doors">{data.doors.map(item => { const filled = !!item.wish_id; const opened = !!item.opened_at; const ready = item.reveal_date <= data.today; return <article key={item.id} className={`door-card ${opened ? "is-open" : filled ? "is-filled" : "is-empty"}`}><b>{String(item.day_number).padStart(2, "0")}</b><small>{item.reveal_date}</small><small>{opened ? "Revealed" : filled ? `From ${item.sender || "Friend"}` : "Empty"}</small>{opened && item.message && <button className="secondary" onClick={() => setSelected(item)}>Read wish</button>}{filled && !opened && <button className="button small" disabled={!ready || busy} onClick={() => reveal(item)}>{ready ? "Reveal" : "Locked"}</button>}</article>; })}</div><button className="button" onClick={share}>Share calendar</button>{notice && <p role="status">{notice}</p>}{error && <p className="error" role="alert">{error}</p>}{selected?.message && <section className="wish-card"><button className="close" onClick={() => setSelected(null)} aria-label="Close wish">×</button><p className="eyebrow">DOOR {selected.day_number} · {selected.sender || "Friend"}</p><p>{selected.message}</p></section>}</main>;
}
function App() { return <BrowserRouter><Routes><Route path="/" element={<Home />} /><Route path="/create" element={<Create />} /><Route path="/party/:id" element={<Party />} /><Route path="/owner/:id" element={<Owner />} /></Routes></BrowserRouter>; }
createRoot(document.getElementById("root")!).render(<App />);
