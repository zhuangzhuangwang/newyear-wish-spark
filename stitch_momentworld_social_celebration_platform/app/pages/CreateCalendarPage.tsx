import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Link } from "react-router";
import { api } from "../lib/api";
import { AppShell } from "../components/common/AppShell";
import { Button } from "../components/common/Button";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: { sitekey: string; callback: (token: string) => void; "expired-callback": () => void; "error-callback": () => void }) => string;
      remove: (widgetId: string) => void;
    };
  }
}

function Turnstile({ onToken, onError }: { onToken: (token: string | null) => void; onError: (message: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  useEffect(() => {
    if (!siteKey) return;
    let widget = "";
    let cancelled = false;
    const render = () => { if (!cancelled && container.current && window.turnstile) widget = window.turnstile.render(container.current, { sitekey: siteKey, callback: onToken, "expired-callback": () => onToken(null), "error-callback": () => { onToken(null); onError("Security check failed. Please try again."); } }); };
    if (window.turnstile) render();
    else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile="true"]');
      const script = existing ?? document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = "true";
      script.addEventListener("load", render);
      script.addEventListener("error", () => onError("Security verification could not load."));
      if (!existing) document.head.appendChild(script);
    }
    return () => { cancelled = true; if (widget) window.turnstile?.remove(widget); };
  }, [siteKey, onToken, onError]);
  return siteKey ? <div className="turnstile-slot" ref={container} aria-label="Security verification" /> : <p className="turnstile-note">Local development uses the local Turnstile bypass. Production builds need a configured site key.</p>;
}

const themes = [{ id: "ny", label: "New Year" }, { id: "house", label: "Cozy House" }, { id: "valentine", label: "Valentine" }, { id: "graduation", label: "Graduation" }];

export function CreateCalendarPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const turnstileRequired = import.meta.env.PROD && import.meta.env.VITE_APP_ENV !== "development";
  const setTokenStable = useCallback((value: string | null) => setToken(value), []);
  const setErrorStable = useCallback((value: string) => setError(value), []);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const todayParts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const today = `${todayParts.find(part => part.type === "year")?.value}-${todayParts.find(part => part.type === "month")?.value}-${todayParts.find(part => part.type === "day")?.value}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const created = await api<{ ownerUrl: string }>("/api/calendars", { method: "POST", body: JSON.stringify({ ownerName: form.get("ownerName"), title: form.get("title"), themeId: form.get("themeId"), timezone: form.get("timezone"), startDate: form.get("startDate"), turnstileToken: token }) });
      navigate(created.ownerUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Calendar could not be created.");
      setToken(null);
      setBusy(false);
    }
  }

  return <AppShell compact><main className="form-page">
    <Link className="back-link" to="/">← Back to MomentWorld</Link>
    <div className="form-page__heading"><p className="mw-eyebrow">MAKE A LITTLE ROOM FOR MAGIC</p><h1>Create your calendar</h1><p>Choose the first reveal day. We will create twelve consecutive daily doors in your time zone.</p></div>
    <form className="mw-form" onSubmit={submit}>
      <label>Your name<input name="ownerName" required maxLength={40} autoComplete="name" /></label>
      <label>Calendar name<input name="title" required maxLength={80} placeholder="A year of little surprises" /></label>
      <label>Theme<select name="themeId">{themes.map(theme => <option value={theme.id} key={theme.id}>{theme.label}</option>)}</select></label>
      <label>First reveal date<input type="date" name="startDate" required min={today} defaultValue={today} /></label>
      <label>Calendar time zone<input name="timezone" required maxLength={64} defaultValue={zone} list="timezones" /><datalist id="timezones"><option value="UTC" /><option value="America/Los_Angeles" /><option value="America/New_York" /><option value="Europe/London" /><option value="Asia/Shanghai" /><option value="Asia/Tokyo" /></datalist></label>
      <Turnstile onToken={setTokenStable} onError={setErrorStable} />
      {turnstileRequired && !import.meta.env.VITE_TURNSTILE_SITE_KEY && <p className="mw-error" role="alert">Calendar creation is unavailable until the Turnstile site key is configured.</p>}
      <Button type="submit" disabled={busy || (turnstileRequired && !import.meta.env.VITE_TURNSTILE_SITE_KEY) || (!!import.meta.env.VITE_TURNSTILE_SITE_KEY && !token)}>{busy ? "Creating…" : "Create calendar"}</Button>
      {error && <p className="mw-error" role="alert">{error}</p>}
    </form>
  </main></AppShell>;
}
